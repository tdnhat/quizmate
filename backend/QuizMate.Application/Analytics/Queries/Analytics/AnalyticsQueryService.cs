using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Assignments;
using QuizMate.Application.Classrooms;
using QuizMate.Application.Common;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Analytics.Metrics;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.QuizSessions.Repositories;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Analytics.Queries.Analytics
{
    internal sealed class AnalyticsQueryService : IAnalyticsQueryService
    {
        private readonly IStudentTopicMasteryRepository _studentTopicMasteryRepo;
        private readonly IQuizPermissionChecker _quizPermissions;
        private readonly IMistakeEntryRepository _mistakeEntryRepo;
        private readonly IParentWeeklyDigestRepository _parentWeeklyDigestRepo;
        private readonly IParentStudentLinkRepository _parentStudentLinkRepo;
        private readonly IClassroomRepository _classroomRepo;
        private readonly IClassroomMemberRepository _classroomMemberRepo;
        private readonly IAssignmentRepository _assignmentRepo;
        private readonly IQuizRepository _quizRepo;
        private readonly ITopicRepository _topicRepo;
        private readonly IStudentProfileRepository _studentProfileRepo;
        private readonly ITeacherProfileRepository _teacherProfileRepo;
        private readonly IQuizSessionRepository _quizSessionRepo;
        private readonly IResultRepository _resultRepo;
        private readonly IClassroomPermissionChecker _classroomPermissionChecker;
        private readonly IUnrevealedExamProvider _unrevealedExamProvider;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public AnalyticsQueryService(IStudentTopicMasteryRepository studentTopicMasteryRepo
            , IQuizPermissionChecker quizPermissions
            , IMistakeEntryRepository mistakeEntryRepo
            , IParentWeeklyDigestRepository parentWeeklyDigestRepo
            , IParentStudentLinkRepository parentStudentLinkRepo
            , IClassroomRepository classroomRepo
            , IClassroomMemberRepository classroomMemberRepo
            , IAssignmentRepository assignmentRepo
            , IQuizRepository quizRepo
            , ITopicRepository topicRepo
            , IStudentProfileRepository studentProfileRepo
            , ITeacherProfileRepository teacherProfileRepo
            , IQuizSessionRepository quizSessionRepo
            , IResultRepository resultRepo
            , IClassroomPermissionChecker classroomPermissionChecker
            , IUnrevealedExamProvider unrevealedExamProvider
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _studentTopicMasteryRepo = studentTopicMasteryRepo;
            _quizPermissions = quizPermissions;
            _mistakeEntryRepo = mistakeEntryRepo;
            _parentWeeklyDigestRepo = parentWeeklyDigestRepo;
            _parentStudentLinkRepo = parentStudentLinkRepo;
            _classroomRepo = classroomRepo;
            _classroomMemberRepo = classroomMemberRepo;
            _assignmentRepo = assignmentRepo;
            _quizRepo = quizRepo;
            _topicRepo = topicRepo;
            _studentProfileRepo = studentProfileRepo;
            _teacherProfileRepo = teacherProfileRepo;
            _quizSessionRepo = quizSessionRepo;
            _resultRepo = resultRepo;
            _classroomPermissionChecker = classroomPermissionChecker;
            _unrevealedExamProvider = unrevealedExamProvider;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public async Task<LearningProgressResponse> GetMyProgressAsync(CancellationToken cancellationToken)
        {
            EnsureAuthenticated();
            const int dailyLimit = 5;
            const int xpPerQuiz = 10;
            var studentId = _currentUser.Id;
            var now = _timeProvider.GetUtcNow().UtcDateTime;
            // The immutable submission time, not the worker's clock, determines the Vietnam day.
            // Read committed events directly so retries and job replays never require a repair write.
            var today = now.AddHours(7).Date;
            var days = await _resultRepo.GetQuery(r => r.UserId == studentId && r.AttemptedAt <= now &&
                    r.Source != ResultSource.Retry && !r.RetryOfResultId.HasValue)
                .GroupBy(r => r.AttemptedAt.AddHours(7).Date)
                .Select(group => new { Day = group.Key, Count = group.Select(r => r.QuizId).Distinct().Count() })
                .ToDictionaryAsync(row => row.Day, row => row.Count, cancellationToken);
            var total = days.Values.Sum(count => Math.Min(count, dailyLimit) * xpPerQuiz);
            var cursor = days.ContainsKey(today) ? today : today.AddDays(-1);
            var streak = 0;
            while (days.ContainsKey(cursor))
            {
                streak++;
                cursor = cursor.AddDays(-1);
            }
            return new(total, streak, days.GetValueOrDefault(today), dailyLimit, [1, 3],
                new DateTimeOffset(today.AddDays(1).AddHours(-7), TimeSpan.Zero));
        }

        public Task<StudentSkillMapResponse> GetMySkillMapAsync(int? subjectId, CancellationToken cancellationToken)
        {
            EnsureAuthenticated();
            return BuildSkillMapAsync(_currentUser.Id, subjectId, cancellationToken);
        }

        public async Task<PagingResult<MistakeEntryResponse>> ListMyMistakesAsync(ListMistakesRequest request
            , CancellationToken cancellationToken, int? entryId = null)
        {
            EnsureAuthenticated();
            var studentId = _currentUser.Id;
            var hiddenQuizIds = await _unrevealedExamProvider.GetQuizIdsAsync(studentId, cancellationToken);
            // Solo exam settings live on the frozen publication. Filter before
            // pagination so even the notebook count respects delayed release.
            var publications = await _resultRepo.GetQuery(result => result.UserId == studentId
                    && !result.AssignmentId.HasValue && result.Publication.ExamSettings != null)
                .Select(result => new { result.PublishedId, result.Publication.ExamSettings })
                .Distinct()
                .ToListAsync(cancellationToken);
            var now = _timeProvider.GetUtcNow();
            var unreleased = publications.Where(item => item.ExamSettings?.RevealAnswers(now) == false)
                .Select(item => item.PublishedId).ToList();
            var query = _mistakeEntryRepo.GetByStudentQuery(studentId
                    , request.IncludeResolved
                    , request.SubjectId
                    , request.TopicId
                    , hiddenQuizIds)
                .Where(entry => !unreleased.Contains(entry.Question.QuizId))
                .AsNoTracking();

            if (entryId.HasValue) query = query.Where(entry => entry.Id == entryId.Value);
            var page = await query
                .OrderByDescending(entry => entry.LastWrongAt)
                .ThenBy(entry => entry.Id)
                .Select(MistakeEntryResponse.GetSelection())
                .ToPagingResultAsync(request, cancellationToken);

            if (page.Items.Count == 0) return page;
            var quizIds = page.Items.Select(item => item.QuizId).Distinct().ToList();
            var questionIds = page.Items.Select(item => item.QuestionId).Distinct().ToList();
            // A classroom grant is not permission to take the authoring quiz independently.
            // A new publication can also have entirely different questions.
            var readable = await _quizPermissions.GetReadableQuery()
                .Where(quiz => quizIds.Contains(quiz.Id) && quiz.Status == QuizStatus.Published)
                .SelectMany(quiz => quiz.PublishedCopy!.Questions
                    .Where(question => questionIds.Contains(question.Id))
                    .Select(question => new { QuizId = quiz.Id, QuestionId = question.Id }))
                .ToListAsync(cancellationToken);
            var available = readable.Select(item => (item.QuizId, item.QuestionId)).ToHashSet();

            // Offer a matching owned result, never infer an assignment from the quiz alone.
            var assigned = _assignmentRepo.GetActiveTargetedByStudentQuery(studentId).Select(a => a.Id);
            var reviews = await _resultRepo.GetQuery(result => result.UserId == studentId
                    && result.AssignmentId.HasValue && assigned.Contains(result.AssignmentId.Value)
                    && quizIds.Contains(result.QuizId))
                .SelectMany(result => result.ResultAnswers
                    .Where(answer => !answer.IsCorrect && questionIds.Contains(answer.QuestionId))
                    .Select(answer => new { result.QuizId, answer.QuestionId, ResultId = result.Id }))
                .GroupBy(item => new { item.QuizId, item.QuestionId })
                .Select(group => new { group.Key.QuizId, group.Key.QuestionId, Id = group.Max(item => item.ResultId) })
                .ToListAsync(cancellationToken);
            var byQuestion = reviews.ToDictionary(item => (item.QuizId, item.QuestionId), item => item.Id);
            foreach (var item in page.Items)
            {
                var key = (item.QuizId, item.QuestionId);
                item.CanOpenQuiz = available.Contains(key);
                if (byQuestion.TryGetValue(key, out var resultId)) item.ReviewResultId = resultId;
            }
            // Pin practice to the notebook question, never substitute a newer publication.
            var eligible = page.Items.Where(item => (item.CanOpenQuiz || item.ReviewResultId.HasValue)
                    && (!item.IsResolved || entryId.HasValue))
                .ToDictionary(item => item.QuestionId);
            if (eligible.Count > 0)
            {
                var ids = eligible.Keys.ToArray();
                var entries = await _mistakeEntryRepo.GetQuery(entry => entry.StudentId == studentId &&
                        ids.Contains(entry.QuestionId))
                    .AsNoTracking().Include(entry => entry.Question).ThenInclude(question => question.Answers)
                    .ToListAsync(cancellationToken);
                foreach (var entry in entries)
                {
                    var question = entry.Question;
                    var answers = question.Answers.OrderBy(answer => answer.Index).ToList();
                    if (question.QuestionType == QuestionType.Ordering)
                        answers = answers.OrderBy(_ => Random.Shared.Next()).ToList();
                    eligible[question.Id].PracticeQuestion = new(question.Id, question.Text,
                        question.QuestionType.ToString(), question.ContentFormat.ToString(), question.Points,
                        null, question.ImageUrl, question.AudioUrl,
                        question.QuestionType == QuestionType.FillInTheBlank ? [] :
                            answers.Select(answer => new QuizMate.Contracts.Quizzes.Responses.TakeQuizAnswerResponse(
                                answer.Id, answer.Text)).ToList(),
                        question.QuestionType == QuestionType.Matching
                            ? answers.Where(answer => answer.MatchText != null).Select(answer => answer.MatchText!).Order().ToList()
                            : [],
                        question.QuestionType == QuestionType.FillInTheBlank &&
                            QuizMate.Domain.Quizzes.Entities.Question.UsesCodeInput(question.GradingConfig));
                }
            }
            return page;
        }

        public async Task<ClassKnowledgeHeatmapResponse> GetClassroomHeatmapAsync(int classroomId
            , int? subjectId
            , CancellationToken cancellationToken)
        {
            var classroom = await _classroomPermissionChecker.EnsureCanManageAsync(classroomId, cancellationToken);
            var effectiveSubjectId = subjectId ?? classroom.SubjectId;

            var students = await _classroomMemberRepo.ListActiveStudentsAsync(classroomId, cancellationToken);

            var studentIds = students.Select(student => student.StudentId).ToList();
            var classAssignments = _assignmentRepo.GetQuery(a => a.ClassroomId == classroomId).Select(a => a.Id);
            var pending = await _resultRepo.GetQuery(r => !r.AnalyticsProcessed && r.AssignmentId.HasValue &&
                    classAssignments.Contains(r.AssignmentId.Value) && studentIds.Contains(r.UserId) &&
                    (!effectiveSubjectId.HasValue || r.Publication.SubjectId == effectiveSubjectId))
                .AnyAsync(cancellationToken);
            var masteryQuery = _studentTopicMasteryRepo.GetQuery(mastery => studentIds.Contains(mastery.StudentId))
                .AsNoTracking();
            if (effectiveSubjectId.HasValue)
            {
                var filterSubjectId = effectiveSubjectId.Value;
                masteryQuery = masteryQuery.Where(mastery => mastery.SubjectId == filterSubjectId);
            }

            // Cells average the cognitive levels of one topic, so the heatmap stays one column per topic.
            var cells = await masteryQuery
                .GroupBy(mastery => new { mastery.StudentId, mastery.TopicId, TopicName = mastery.Topic.Name })
                .Select(group => new
                {
                    group.Key.StudentId,
                    group.Key.TopicId,
                    group.Key.TopicName,
                    MasteryScore = group.Average(mastery => mastery.MasteryScore),
                    TotalAttempted = group.Sum(mastery => mastery.TotalAttempted),
                })
                .ToListAsync(cancellationToken);

            var topics = cells
                .GroupBy(cell => new { cell.TopicId, cell.TopicName })
                .Select(group => new HeatmapTopicColumn
                {
                    TopicId = group.Key.TopicId,
                    TopicName = group.Key.TopicName,
                    AverageMastery = Round(group.Average(cell => cell.MasteryScore)),
                })
                .OrderBy(topic => topic.TopicName)
                .ThenBy(topic => topic.TopicId)
                .ToList();

            var cellsByStudent = cells.ToLookup(cell => cell.StudentId);
            var rows = students.Select(student =>
            {
                var studentCells = cellsByStudent[student.StudentId].ToDictionary(cell => cell.TopicId);
                return new HeatmapStudentRow
                {
                    StudentId = student.StudentId,
                    UserName = student.UserName,
                    DisplayName = student.DisplayName,
                    Cells = topics.Select(topic => studentCells.TryGetValue(topic.TopicId, out var cell)
                            ? new HeatmapCell
                            {
                                TopicId = topic.TopicId,
                                MasteryScore = Round(cell.MasteryScore),
                                TotalAttempted = cell.TotalAttempted,
                            }
                            : new HeatmapCell { TopicId = topic.TopicId })
                        .ToList(),
                };
            }).ToList();

            return new ClassKnowledgeHeatmapResponse
            {
                ClassroomId = classroomId,
                HasPendingAnalytics = pending,
                Topics = topics,
                Students = rows,
                WeakestTopics = topics
                    .Where(topic => topic.AverageMastery < MasteryThresholds.Weak)
                    .OrderBy(topic => topic.AverageMastery)
                    .Take(MasteryThresholds.HighlightCount)
                    .ToList(),
            };
        }

        public async Task<ParentChildDashboardResponse> GetChildDashboardAsync(int studentId
            , CancellationToken cancellationToken)
        {
            EnsureAuthenticated();
            var displayName = await GetLinkedChildDisplayNameAsync(studentId, cancellationToken);

            var now = Now;
            var since = now.AddDays(-MasteryThresholds.RecentDays);
            var activity = StudyActivity.Summarize(await _resultRepo.GetByStudentSinceQuery(studentId, since)
                .AsNoTracking()
                .Select(result => new StudyAttempt(result.TimeTaken, result.Source, result.Score, result.MaxScore))
                .ToListAsync(cancellationToken));

            var pendingAssignments = await _assignmentRepo.CountPendingForStudentAsync(studentId, now, cancellationToken);

            return new ParentChildDashboardResponse
            {
                StudentId = studentId,
                DisplayName = displayName,
                StudySecondsLast7Days = activity.StudySeconds,
                QuizzesCompletedLast7Days = activity.QuizzesCompleted,
                AssignmentsCompletedLast7Days = activity.AssignmentsCompleted,
                PendingAssignmentsCount = pendingAssignments,
                AveragePassRateLast7Days = Round(activity.AveragePassRate),
                SkillMap = await BuildSkillMapAsync(studentId, null, cancellationToken),
            };
        }

        public Task<PagingResult<ParentWeeklyDigestResponse>> ListMyWeeklyDigestsAsync(ListWeeklyDigestsRequest request
            , CancellationToken cancellationToken)
        {
            EnsureAuthenticated();
            var parentId = _currentUser.Id;
            var activeStudentIds = _parentStudentLinkRepo.GetActiveByParentQuery(parentId)
                .Select(link => link.StudentId!.Value);
            var query = _parentWeeklyDigestRepo.GetQuery(digest => digest.ParentId == parentId
                    && activeStudentIds.Contains(digest.StudentId))
                .AsNoTracking();

            if (request.StudentId.HasValue)
            {
                var filterStudentId = request.StudentId.Value;
                query = query.Where(digest => digest.StudentId == filterStudentId);
            }

            if (request.DigestId is int digestId)
            {
                query = query.Where(digest => digest.Id == digestId);
            }

            if (request.UnreadOnly)
            {
                query = query.Where(digest => !digest.IsRead);
            }

            return query
                .OrderByDescending(digest => digest.WeekStartUtc)
                .ThenBy(digest => digest.Id)
                .Select(ParentWeeklyDigestResponse.GetSelection())
                .ToPagingResultAsync(request, cancellationToken);
        }

        private async Task<StudentSkillMapResponse> BuildSkillMapAsync(int studentId
            , int? subjectId
            , CancellationToken cancellationToken)
        {
            var results = _resultRepo.GetQuery(result => result.UserId == studentId
                && (!subjectId.HasValue || result.Publication.SubjectId == subjectId));
            var sessions = _quizSessionRepo.GetQuery(session => session.Status == QuizSessionStatus.Completed
                && (!subjectId.HasValue || session.Publication.SubjectId == subjectId)
                && session.Participants.Any(participant => participant.UserId == studentId && participant.Answers.Any()));
            // One row each, unprocessed first: none means no attempt, false means one still waits for its job.
            var resultProcessed = await results
                .OrderBy(result => result.AnalyticsProcessed)
                .Select(result => (bool?)result.AnalyticsProcessed)
                .FirstOrDefaultAsync(cancellationToken);
            var sessionProcessed = await sessions
                .OrderBy(session => session.AnalyticsProcessed)
                .Select(session => (bool?)session.AnalyticsProcessed)
                .FirstOrDefaultAsync(cancellationToken);
            var pending = resultProcessed == false || sessionProcessed == false;

            var query = _studentTopicMasteryRepo.GetQuery(mastery => mastery.StudentId == studentId)
                .AsNoTracking();
            if (subjectId.HasValue)
            {
                var filterSubjectId = subjectId.Value;
                query = query.Where(mastery => mastery.SubjectId == filterSubjectId);
            }

            var items = await query
                .OrderBy(mastery => mastery.Subject.Name)
                .ThenBy(mastery => mastery.Topic.Name)
                .ThenBy(mastery => mastery.CognitiveLevel)
                .Select(TopicMasteryItemResponse.GetSelection())
                .ToListAsync(cancellationToken);

            var totalAttempted = items.Sum(item => item.TotalAttempted);
            var overall = totalAttempted > 0
                ? Round(items.Sum(item => item.MasteryScore * item.TotalAttempted) / totalAttempted)
                : 0m;

            return new StudentSkillMapResponse
            {
                HasAttempts = items.Count > 0 || resultProcessed.HasValue || sessionProcessed.HasValue,
                HasPendingAnalytics = pending,
                StudentId = studentId,
                OverallMastery = overall,
                Items = items,
                Strengths = items
                    .Where(item => item.MasteryScore >= MasteryThresholds.Strong)
                    .OrderByDescending(item => item.MasteryScore)
                    .ThenByDescending(item => item.TotalAttempted)
                    .Take(MasteryThresholds.HighlightCount)
                    .ToList(),
                Weaknesses = items
                    .Where(item => item.MasteryScore < MasteryThresholds.Weak)
                    .OrderBy(item => item.MasteryScore)
                    .ThenByDescending(item => item.TotalAttempted)
                    .Take(MasteryThresholds.HighlightCount)
                    .ToList(),
            };
        }

        private async Task<string> GetLinkedChildDisplayNameAsync(int studentId, CancellationToken cancellationToken)
        {
            var displayName = await _parentStudentLinkRepo.GetActiveChildLinkQuery(studentId, _currentUser.Id, _currentUser.IsAdmin)
                .AsNoTracking()
                .Select(link => link.Student!.DisplayName)
                .FirstOrDefaultAsync(cancellationToken);

            return displayName ?? throw new NotFoundException("Linked child not found.");
        }

        private void EnsureAuthenticated()
        {
            if (!_currentUser.IsAuthenticated)
            {
                throw new UnauthorizedException("Authentication is required.");
            }
        }

        public async Task<TeacherDashboardResponse> GetTeacherDashboardAsync(CancellationToken cancellationToken)
        {
            EnsureAuthenticated();
            if (!_currentUser.IsAdmin && !_currentUser.IsInRole(RoleNames.Teacher))
            {
                throw new ForbiddenException("Only teachers or administrators can access the teacher dashboard.");
            }

            var teacherId = _currentUser.Id;
            var now = Now;
            var sevenDaysAgo = now.AddDays(-7);
            var fourteenDaysAgo = now.AddDays(-14);

            var activeClassroomIds = await _classroomRepo
                .GetQuery(c => c.TeacherId == teacherId && !c.IsArchived)
                .Select(c => c.Id)
                .ToListAsync(cancellationToken);

            if (activeClassroomIds.Count == 0)
            {
                return new TeacherDashboardResponse(0, 0, 0, 0, 0, 0, 0);
            }

            var membersQuery = _classroomMemberRepo.GetQuery(m => activeClassroomIds.Contains(m.ClassroomId));

            var activeStudentIds = await membersQuery
                .Where(m => m.Status == ClassroomMemberStatus.Active)
                .Select(m => m.StudentId)
                .Distinct()
                .ToListAsync(cancellationToken);

            var pendingJoinRequestsCount = await membersQuery
                .CountAsync(m => m.Status == ClassroomMemberStatus.Pending, cancellationToken);

            var teacherAssignmentsQuery = _assignmentRepo.GetQuery(a => activeClassroomIds.Contains(a.ClassroomId));
            var openAssignmentCount = await teacherAssignmentsQuery
                .CountAsync(a => a.Status == AssignmentStatus.Published && (!a.DueAt.HasValue || a.DueAt.Value >= now), cancellationToken);

            var assignmentIds = await teacherAssignmentsQuery
                .Select(a => a.Id)
                .ToListAsync(cancellationToken);

            var weeklySubmissions = 0;
            var previousWeeklySubmissions = 0;
            if (assignmentIds.Count > 0)
            {
                var assignmentResultsQuery = _resultRepo.GetByAssignmentsQuery(assignmentIds);
                weeklySubmissions = await assignmentResultsQuery
                    .CountAsync(r => r.AttemptedAt >= sevenDaysAgo && r.AttemptedAt <= now, cancellationToken);
                previousWeeklySubmissions = await assignmentResultsQuery
                    .CountAsync(r => r.AttemptedAt >= fourteenDaysAgo && r.AttemptedAt < sevenDaysAgo, cancellationToken);
            }

            var deltaPercent = previousWeeklySubmissions == 0
                ? (weeklySubmissions > 0 ? 100d : 0d)
                : Math.Round((weeklySubmissions - previousWeeklySubmissions) * 100d / previousWeeklySubmissions, 1);

            var weakTopicsCount = 0;
            if (activeStudentIds.Count > 0)
            {
                weakTopicsCount = await _studentTopicMasteryRepo
                    .GetQuery(m => activeStudentIds.Contains(m.StudentId))
                    .GroupBy(m => m.TopicId)
                    .Select(g => new { Average = g.Average(x => x.MasteryScore) })
                    .CountAsync(x => x.Average < 50m, cancellationToken);
            }

            return new TeacherDashboardResponse(
                activeClassroomIds.Count,
                activeStudentIds.Count,
                weeklySubmissions,
                deltaPercent,
                openAssignmentCount,
                pendingJoinRequestsCount,
                weakTopicsCount);
        }

        public async Task<AdminDashboardResponse> GetAdminDashboardAsync(CancellationToken cancellationToken)
        {
            EnsureAuthenticated();
            if (!_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can access the admin dashboard.");
            }

            var now = Now;
            var sevenDaysAgo = now.AddDays(-7);
            var thirtyDaysAgo = now.AddDays(-30);

            var publicQuizzesQuery = _quizRepo.GetQuery(q => q.IsPublic && q.Status == QuizStatus.Published);
            var publicQuizzesCount = await publicQuizzesQuery.CountAsync(cancellationToken);
            var publicQuizzesWeeklyDelta = await publicQuizzesQuery
                .CountAsync(q => q.PublishedOn.HasValue && q.PublishedOn.Value >= sevenDaysAgo, cancellationToken);

            var recentResultsQuery = _resultRepo.GetQuery(r => r.AttemptedAt >= thirtyDaysAgo && r.AttemptedAt <= now);
            var attemptsLast30Days = await recentResultsQuery.CountAsync(cancellationToken);
            var passedLast30Days = attemptsLast30Days > 0
                ? await recentResultsQuery.CountAsync(r => r.IsPassed, cancellationToken)
                : 0;
            var passRateLast30Days = attemptsLast30Days > 0
                ? Math.Round(passedLast30Days * 100d / attemptsLast30Days, 1)
                : 0d;

            var curriculumTopicsCount = await _topicRepo.GetActiveOfficialQuery().CountAsync(cancellationToken);

            var studentCount = await _studentProfileRepo.GetQuery().CountAsync(cancellationToken);
            var teacherCount = await _teacherProfileRepo.GetQuery().CountAsync(cancellationToken);
            var parentCount = await _parentStudentLinkRepo.GetAllActiveWithStudentsQuery()
                .Select(link => link.ParentId)
                .Distinct()
                .CountAsync(cancellationToken);

            var activeUsersByRole = new Dictionary<string, int>
            {
                [RoleNames.Student] = studentCount,
                [RoleNames.Teacher] = teacherCount,
                [RoleNames.Parent] = parentCount,
                [RoleNames.Admin] = 1,
            };

            return new AdminDashboardResponse(
                publicQuizzesCount,
                publicQuizzesWeeklyDelta,
                attemptsLast30Days,
                passRateLast30Days,
                activeUsersByRole,
                curriculumTopicsCount,
                PendingApprovalCount: 0,
                ReportedQuizzesCount: 0);
        }

        private static decimal Round(decimal value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);
    }
}
