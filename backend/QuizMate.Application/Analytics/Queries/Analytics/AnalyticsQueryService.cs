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
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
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
        private readonly IClassroomMemberRepository _classroomMemberRepo;
        private readonly IAssignmentRepository _assignmentRepo;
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
            , IClassroomMemberRepository classroomMemberRepo
            , IAssignmentRepository assignmentRepo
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
            _classroomMemberRepo = classroomMemberRepo;
            _assignmentRepo = assignmentRepo;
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

        private static decimal Round(decimal value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);
    }
}
