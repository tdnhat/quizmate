using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Assignments;
using QuizMate.Application.Classrooms;
using QuizMate.Application.Common;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Analytics.Queries.Analytics
{
    internal sealed class AnalyticsQueryService : IAnalyticsQueryService
    {
        private readonly IStudentTopicMasteryRepository studentTopicMasteryRepo;
        private readonly IMistakeEntryRepository mistakeEntryRepo;
        private readonly IParentWeeklyDigestRepository parentWeeklyDigestRepo;
        private readonly IParentStudentLinkRepository parentStudentLinkRepo;
        private readonly IClassroomMemberRepository classroomMemberRepo;
        private readonly IAssignmentRepository assignmentRepo;
        private readonly IResultRepository resultRepo;
        private readonly IClassroomPermissionChecker _classroomPermissions;
        private readonly IUnrevealedExamProvider _unrevealedExamProvider;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public AnalyticsQueryService(IStudentTopicMasteryRepository studentTopicMasteryRepo
            , IMistakeEntryRepository mistakeEntryRepo
            , IParentWeeklyDigestRepository parentWeeklyDigestRepo
            , IParentStudentLinkRepository parentStudentLinkRepo
            , IClassroomMemberRepository classroomMemberRepo
            , IAssignmentRepository assignmentRepo
            , IResultRepository resultRepo
            , IClassroomPermissionChecker classroomPermissions
            , IUnrevealedExamProvider unrevealedExamProvider
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _studentTopicMasteryRepo = studentTopicMasteryRepo;
            _mistakeEntryRepo = mistakeEntryRepo;
            _parentWeeklyDigestRepo = parentWeeklyDigestRepo;
            _parentStudentLinkRepo = parentStudentLinkRepo;
            _classroomMemberRepo = classroomMemberRepo;
            _assignmentRepo = assignmentRepo;
            _resultRepo = resultRepo;
            _classroomPermissions = classroomPermissions;
            _unrevealedExamProvider = unrevealedExamProvider;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public Task<StudentSkillMapResponse> GetMySkillMapAsync(int? subjectId, CancellationToken cancellationToken)
        {
            EnsureAuthenticated();
            return BuildSkillMapAsync(_currentUser.Id, subjectId, cancellationToken);
        }

        public async Task<PagingResult<MistakeEntryResponse>> ListMyMistakesAsync(ListMistakesRequest request
            , CancellationToken cancellationToken)
        {
            EnsureAuthenticated();
            var studentId = _currentUser.Id;
            var hiddenQuizIds = await _unrevealedExamProvider.GetQuizIdsAsync(studentId, cancellationToken);
            var query = mistakeEntryRepo.GetQuery(entry => entry.StudentId == studentId
                    && !hiddenQuizIds.Contains(entry.QuizId))
                .AsNoTracking();

            if (!request.IncludeResolved)
            {
                query = query.Where(entry => !entry.IsResolved);
            }

            if (request.SubjectId.HasValue)
            {
                var filterSubjectId = request.SubjectId.Value;
                query = query.Where(entry => entry.Quiz.SubjectId == filterSubjectId);
            }

            if (request.TopicId.HasValue)
            {
                var filterTopicId = request.TopicId.Value;
                query = query.Where(entry => entry.TopicId == filterTopicId);
            }

            return await query
                .OrderByDescending(entry => entry.LastWrongAt)
                .ThenBy(entry => entry.Id)
                .Select(MistakeEntryResponse.GetSelection())
                .ToPagingResultAsync(request, cancellationToken);
        }

        public async Task<ClassKnowledgeHeatmapResponse> GetClassroomHeatmapAsync(int classroomId
            , int? subjectId
            , CancellationToken cancellationToken)
        {
            var classroom = await _classroomPermissions.EnsureCanManageAsync(classroomId, cancellationToken);
            var effectiveSubjectId = subjectId ?? classroom.SubjectId;

            var students = await _classroomMemberRepo.GetQuery(member => member.ClassroomId == classroomId
                    && member.Status == ClassroomMemberStatus.Active)
                .AsNoTracking()
                .OrderBy(member => member.Student.DisplayName)
                .ThenBy(member => member.StudentId)
                .Select(member => new
                {
                    member.StudentId,
                    UserName = member.Student.UserName ?? string.Empty,
                    member.Student.DisplayName,
                })
                .ToListAsync(cancellationToken);

            var studentIds = students.Select(student => student.StudentId).ToList();
            var masteryQuery = studentTopicMasteryRepo.GetQuery(mastery => studentIds.Contains(mastery.StudentId))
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
            var recentResults = await _resultRepo.GetQuery(result => result.UserId == studentId
                    && result.AttemptedAt >= since)
                .AsNoTracking()
                .Select(result => new { result.TimeTaken, result.Source, result.Score, result.MaxScore })
                .ToListAsync(cancellationToken);

            var pendingAssignments = await _assignmentRepo.GetQuery(assignment =>
                    assignment.Status == AssignmentStatus.Published
                    && !assignment.Classroom.IsArchived
                    && assignment.Classroom.Members.Any(member =>
                        member.StudentId == studentId && member.Status == ClassroomMemberStatus.Active)
                    && (assignment.StartAt == null || assignment.StartAt <= now)
                    && (assignment.DueAt == null || assignment.DueAt > now)
                    && (assignment.TargetType == AssignmentTargetType.WholeClass
                        || (assignment.TargetType == AssignmentTargetType.SelectedStudents
                            && assignment.TargetStudentIds.Contains(studentId))
                        || (assignment.TargetType == AssignmentTargetType.Group
                            && assignment.TargetGroup != null
                            && assignment.TargetGroup.GroupMembers.Any(member => member.StudentId == studentId)))
                    && !assignment.Results.Any(result => result.UserId == studentId))
                .CountAsync(cancellationToken);

            return new ParentChildDashboardResponse
            {
                StudentId = studentId,
                DisplayName = displayName,
                StudySecondsLast7Days = recentResults.Sum(result => result.TimeTaken),
                QuizzesCompletedLast7Days = recentResults.Count,
                AssignmentsCompletedLast7Days = recentResults.Count(result => result.Source == ResultSource.Assignment),
                PendingAssignmentsCount = pendingAssignments,
                AveragePassRateLast7Days = recentResults.Count > 0
                    ? Round(recentResults.Average(result => result.MaxScore > 0 ? result.Score / result.MaxScore * 100m : 0m))
                    : 0m,
                SkillMap = await BuildSkillMapAsync(studentId, null, cancellationToken),
            };
        }

        public Task<PagingResult<ParentWeeklyDigestResponse>> ListMyWeeklyDigestsAsync(ListWeeklyDigestsRequest request
            , CancellationToken cancellationToken)
        {
            EnsureAuthenticated();
            var parentId = _currentUser.Id;
            var query = parentWeeklyDigestRepo.GetQuery(digest => digest.ParentId == parentId)
                .AsNoTracking();

            if (request.StudentId.HasValue)
            {
                var filterStudentId = request.StudentId.Value;
                query = query.Where(digest => digest.StudentId == filterStudentId);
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
            var query = studentTopicMasteryRepo.GetQuery(mastery => mastery.StudentId == studentId)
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

        /// <summary>A parent sees only children with an active link; anyone else gets 404 so links stay private.</summary>
        private async Task<string> GetLinkedChildDisplayNameAsync(int studentId, CancellationToken cancellationToken)
        {
            var parentId = _currentUser.Id;
            var displayName = await _parentStudentLinkRepo.GetQuery(link => link.StudentId == studentId
                    && link.Status == ParentStudentLinkStatus.Active
                    && (_currentUser.IsAdmin || link.ParentId == parentId))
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
