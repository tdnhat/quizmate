using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Classrooms;
using QuizMate.Application.Common;
using QuizMate.Contracts.Assignments.Requests;
using QuizMate.Contracts.Assignments.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Assignments;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Assignments.Queries.Assignments
{
    internal sealed class AssignmentQueryService : IAssignmentQueryService
    {
        private readonly IAssignmentRepository _assignmentRepo;
        private readonly IClassroomMemberRepository _classroomMemberRepo;
        private readonly IResultRepository _resultRepo;
        private readonly IClassroomPermissionChecker _classroomPermissionChecker;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public AssignmentQueryService(IAssignmentRepository assignmentRepo
            , IClassroomMemberRepository classroomMemberRepo
            , IResultRepository resultRepo
            , IClassroomPermissionChecker classroomPermissionChecker
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _assignmentRepo = assignmentRepo;
            _classroomMemberRepo = classroomMemberRepo;
            _resultRepo = resultRepo;
            _classroomPermissionChecker = classroomPermissionChecker;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        public async Task<PagingResult<AssignmentResponse>> ListByClassroomAsync(int classroomId
            , ListAssignmentsRequest request
            , CancellationToken cancellationToken)
        {
            var isManager = await _classroomPermissionChecker.EnsureReadAccessAsync(classroomId, cancellationToken);
            var callerId = _currentUser.Id;

            var query = (isManager
                    ? _assignmentRepo.GetByClassroomQuery(classroomId)
                    : _assignmentRepo.GetTargetedToStudentQuery(callerId)
                        .Where(assignment => assignment.ClassroomId == classroomId))
                .AsNoTracking();

            var page = await ApplyFiltersAndPageAsync(query, request, cancellationToken);
            if (!isManager)
            {
                HideTargetStudents(page.Items);
            }

            return page;
        }

        public async Task<PagingResult<AssignmentResponse>> ListMineAsync(ListMyAssignmentsRequest request, CancellationToken cancellationToken)
        {
            var studentId = _currentUser.Id;
            var query = request.Upcoming
                ? _assignmentRepo.GetPendingForStudentQuery(studentId, _timeProvider.GetUtcNow().UtcDateTime)
                    .Where(assignment => !_currentUser.IsAdmin && assignment.Classroom.TeacherId != studentId)
                : _assignmentRepo.GetActiveTargetedByStudentQuery(studentId);
            var page = await ApplyFiltersAndPageAsync(query, request, cancellationToken);
            HideTargetStudents(page.Items);
            return page;
        }

        public async Task<AssignmentResponse> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            var assignment = await _assignmentRepo.GetQuery(candidate => candidate.Id == id)
                    .AsNoTracking()
                    .Select(AssignmentResponse.GetSelection(_currentUser.Id, _currentUser.IsAdmin))
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Assignment not found.");

            var isManager = await _classroomPermissionChecker.EnsureReadAccessAsync(assignment.ClassroomId, cancellationToken);
            if (!isManager)
            {
                var visible = await _assignmentRepo.GetTargetedToStudentQuery(_currentUser.Id)
                    .AnyAsync(candidate => candidate.Id == id, cancellationToken);
                if (!visible)
                {
                    throw new NotFoundException("Assignment not found.");
                }

                HideTargetStudents([assignment]);
            }

            return assignment;
        }

        public async Task<TakeQuizResponse> GetTakeQuizAsync(int id, CancellationToken cancellationToken)
        {
            var callerId = _currentUser.Id;
            var targeted = _assignmentRepo.GetTargetedToStudentQuery(callerId);
            var active = _classroomMemberRepo.GetActiveClassroomIdsQuery(callerId);
            var assignment = await _assignmentRepo.GetQuery(candidate => candidate.Id == id)
                .Select(candidate => new
                {
                    candidate.ShuffleQuestions, candidate.ShuffleAnswers, candidate.Status, candidate.StartAt,
                    candidate.Mode, candidate.ShowCorrectAnswersAfterDue, candidate.DueAt,
                    Manager = _currentUser.IsAdmin || candidate.Classroom.TeacherId == callerId,
                    Active = active.Contains(candidate.ClassroomId),
                    Targeted = targeted.Any(item => item.Id == candidate.Id),
                })
                .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Assignment not found.");

            if (!assignment.Manager)
            {
                if (!assignment.Active)
                {
                    throw new NotFoundException("Classroom not found.");
                }

                if (!assignment.Targeted)
                {
                    throw new NotFoundException("Assignment not found.");
                }

                Assignment.EnsureSubmittable(assignment.Status, assignment.StartAt, assignment.Mode,
                    assignment.ShowCorrectAnswersAfterDue, assignment.DueAt, _timeProvider.GetUtcNow().UtcDateTime);
            }

            var takeQuiz = await _assignmentRepo.GetQuery(candidate => candidate.Id == id)
                    .AsNoTracking()
                    .AsSplitQuery()
                    .Select(TakeQuizResponse.AssignmentSelection)
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");

            AssignmentQuizPreparer.Prepare(takeQuiz, id, callerId, assignment.ShuffleAnswers, assignment.ShuffleQuestions);
            return takeQuiz;
        }

        // Students see that they are targeted, not which classmates are.
        private static void HideTargetStudents(IEnumerable<AssignmentResponse> assignments)
        {
            foreach (var assignment in assignments)
            {
                assignment.TargetStudentIds = [];
            }
        }

        public async Task<PagingResult<ManagedSubmissionResponse>> ListManagedSubmissionsAsync(
            ListManagedSubmissionsRequest request, CancellationToken cancellationToken)
        {
            _classroomPermissionChecker.EnsureTeacherOrAdmin();
            var caller = _currentUser.Id;
            var admin = _currentUser.IsAdmin;
            var now = _timeProvider.GetUtcNow().UtcDateTime;
            var assignments = _assignmentRepo.GetQuery(a => admin || a.Classroom.TeacherId == caller);
            if (request.ClassroomId is int classroomId)
                assignments = assignments.Where(a => a.ClassroomId == classroomId);
            if (request.AssignmentId is int assignmentId)
                assignments = assignments.Where(a => a.Id == assignmentId);
            if (!string.IsNullOrWhiteSpace(request.Classroom))
                assignments = assignments.Where(a => a.Classroom.Name.Contains(request.Classroom.Trim()));
            if (!string.IsNullOrWhiteSpace(request.Assignment))
                assignments = assignments.Where(a => a.Title.Contains(request.Assignment.Trim()));

            // Include targeted students without attempts. Mirror Assignment.ResolveExplicitTargetIds.
            var rows = from a in assignments
                       from m in a.Classroom.Members
                       where m.Status == ClassroomMemberStatus.Active &&
                           (a.TargetType == AssignmentTargetType.WholeClass ||
                            (a.TargetType == AssignmentTargetType.SelectedStudents && a.TargetStudentIds.Contains(m.StudentId)) ||
                            (a.TargetType == AssignmentTargetType.Group && a.TargetGroup != null &&
                                a.TargetGroup.GroupMembers.Any(g => g.StudentId == m.StudentId)))
                       select new
                       {
                           a.ClassroomId, ClassroomName = a.Classroom.Name, AssignmentId = a.Id,
                           a.Title, a.DueAt, m.StudentId, m.Student.DisplayName,
                           UserName = m.Student.UserName ?? string.Empty,
                           Last = a.Results.Where(r => r.UserId == m.StudentId).Max(r => (DateTime?)r.AttemptedAt),
                       };
            if (!string.IsNullOrWhiteSpace(request.Student))
            {
                var search = request.Student.Trim();
                rows = rows.Where(row => row.UserName.Contains(search) || row.DisplayName.Contains(search));
            }
            rows = request.Status switch
            {
                "Late" => rows.Where(row => row.Last > row.DueAt),
                "Submitted" => rows.Where(row => row.Last != null && (row.DueAt == null || row.Last <= row.DueAt)),
                "NotStarted" => rows.Where(row => row.Last == null && (row.DueAt == null || row.DueAt > now)),
                "Overdue" => rows.Where(row => row.Last == null && row.DueAt <= now),
                _ => rows,
            };
            var page = await rows.OrderByDescending(row => row.Last.HasValue)
                .ThenByDescending(row => row.Last).ThenByDescending(row => row.AssignmentId)
                .ThenBy(row => row.StudentId).ToPagingResultAsync(request, cancellationToken);

            // Reuse gradebook scoring only for the requested page, in one batch.
            var ids = page.Items.Select(row => row.AssignmentId).Distinct().ToList();
            var students = page.Items.Select(row => row.StudentId).Distinct().ToList();
            var grades = ids.Count == 0 ? new Dictionary<(int, int), AssignmentGrade>()
                : await AssignmentGrade.Summarize(_resultRepo.GetByAssignmentsQuery(ids)
                    .Where(result => students.Contains(result.UserId)))
                    .ToDictionaryAsync(g => (g.AssignmentId, g.StudentId), cancellationToken);
            var items = page.Items.Select(row =>
            {
                grades.TryGetValue((row.AssignmentId, row.StudentId), out var grade);
                var status = grade == null && row.DueAt <= now
                    ? "Overdue" : AssignmentGrade.Status(grade, row.DueAt).ToString();
                return new ManagedSubmissionResponse(row.ClassroomId, row.ClassroomName,
                    row.AssignmentId, row.Title, row.StudentId, row.DisplayName, row.UserName,
                    row.DueAt, status, grade?.AttemptCount ?? 0, grade?.BestScore, grade?.MaxScore, grade?.LastSubmittedAt);
            }).ToList();
            return new PagingResult<ManagedSubmissionResponse>(items, page.TotalCount, page.Page, page.PageSize);
        }

        public async Task<List<AssignmentSubmissionSummaryResponse>> GetSubmissionsAsync(int assignmentId, CancellationToken cancellationToken)
        {
            var assignment = await _assignmentRepo.GetWithTargetsAsync(assignmentId, cancellationToken)
                ?? throw new NotFoundException("Assignment not found.");

            await _classroomPermissionChecker.EnsureCanManageAsync(assignment.ClassroomId, cancellationToken);

            var activeMembers = await _classroomMemberRepo.ListActiveStudentsAsync(assignment.ClassroomId, cancellationToken);

            var targetedIds = assignment.ResolveTargetedStudentIds(activeMembers.Select(member => member.StudentId));

            var grades = await AssignmentGrade.Summarize(_resultRepo.GetByAssignmentQuery(assignmentId))
                .ToDictionaryAsync(grade => grade.StudentId, cancellationToken);

            return activeMembers.Where(member => targetedIds.Contains(member.StudentId)).Select(member =>
            {
                grades.TryGetValue(member.StudentId, out var grade);
                var status = AssignmentGrade.Status(grade, assignment.DueAt);
                return new AssignmentSubmissionSummaryResponse
                {
                    StudentId = member.StudentId,
                    UserName = member.UserName,
                    DisplayName = member.DisplayName,
                    AttemptCount = grade?.AttemptCount ?? 0,
                    BestResultId = grade?.BestResultId,
                    IsPassed = grade?.IsPassed,
                    BestScore = grade?.BestScore,
                    MaxScore = grade?.MaxScore,
                    BestPassRate = grade?.BestPassRate,
                    LastSubmittedAt = grade?.LastSubmittedAt,
                    IsLate = status == SubmissionStatus.Late,
                    SubmissionStatus = status.ToString(),
                };
            }).ToList();
        }

        public async Task<ClassroomGradebookResponse> GetClassroomGradebookAsync(int classroomId, CancellationToken cancellationToken)
        {
            await _classroomPermissionChecker.EnsureCanManageAsync(classroomId, cancellationToken);

            var assignmentRows = await _assignmentRepo.GetByClassroomQuery(classroomId)
                .AsNoTracking()
                .OrderBy(assignment => assignment.CreatedAt)
                .ThenBy(assignment => assignment.Id)
                .Select(assignment => new
                {
                    Column = new GradebookAssignmentColumn
                    {
                        AssignmentId = assignment.Id,
                        Title = assignment.Title,
                        DueAt = assignment.DueAt,
                        Mode = assignment.Mode.ToString(),
                    },
                    assignment.TargetType,
                    assignment.TargetStudentIds,
                    GroupStudentIds = assignment.TargetGroup != null
                        ? assignment.TargetGroup.GroupMembers.Select(member => member.StudentId).ToList()
                        : new List<int>(),
                })
                .AsSplitQuery()
                .ToListAsync(cancellationToken);
            var assignments = assignmentRows.Select(row => row.Column).ToList();
            // A null set means the assignment targets the whole class.
            var targetedByAssignment = assignmentRows.ToDictionary(row => row.Column.AssignmentId
                , row => Assignment.ResolveExplicitTargetIds(row.TargetType, row.GroupStudentIds, row.TargetStudentIds));

            var students = await _classroomMemberRepo.ListActiveStudentsAsync(classroomId, cancellationToken);

            var assignmentIds = assignments.Select(column => column.AssignmentId).ToList();
            var grades = assignmentIds.Count == 0
                ? new Dictionary<(int, int), AssignmentGrade>()
                : await AssignmentGrade.Summarize(_resultRepo.GetByAssignmentsQuery(assignmentIds))
                    .ToDictionaryAsync(grade => (grade.StudentId, grade.AssignmentId), cancellationToken);

            var rows = students.Select(student =>
            {
                var cells = assignments.Select(column =>
                {
                    grades.TryGetValue((student.StudentId, column.AssignmentId), out var grade);
                    var targets = targetedByAssignment[column.AssignmentId];
                    var targeted = targets == null || targets.Contains(student.StudentId);
                    return new GradebookCell
                    {
                        AssignmentId = column.AssignmentId,
                        AttemptCount = grade?.AttemptCount ?? 0,
                        BestScore = grade?.BestScore,
                        MaxScore = grade?.MaxScore,
                        BestPassRate = grade?.BestPassRate,
                        SubmissionStatus = AssignmentGrade.Status(grade, column.DueAt, targeted).ToString(),
                    };
                }).ToList();

                return new GradebookStudentRow
                {
                    StudentId = student.StudentId,
                    UserName = student.UserName,
                    DisplayName = student.DisplayName,
                    Cells = cells,
                };
            }).ToList();

            return new ClassroomGradebookResponse
            {
                ClassroomId = classroomId,
                Assignments = assignments,
                Students = rows,
            };
        }

        private Task<PagingResult<AssignmentResponse>> ApplyFiltersAndPageAsync(IQueryable<Assignment> query
            , ListAssignmentsRequest request
            , CancellationToken cancellationToken)
        {
            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim();
                query = query.Where(assignment => assignment.Title.Contains(search));
            }

            if (request.Status.HasValue)
            {
                var status = request.Status.Value;
                query = query.Where(assignment => assignment.Status == status);
            }

            if (request.Mode.HasValue)
            {
                var mode = request.Mode.Value;
                query = query.Where(assignment => assignment.Mode == mode);
            }

            var ordered = request is ListMyAssignmentsRequest { Upcoming: true }
                ? query.OrderBy(assignment => assignment.DueAt == null).ThenBy(assignment => assignment.DueAt)
                : query.OrderByDescending(assignment => assignment.CreatedAt);

            return ordered
                .ThenBy(assignment => assignment.Id)
                .Select(AssignmentResponse.GetSelection(_currentUser.Id, _currentUser.IsAdmin))
                .ToPagingResultAsync(request, cancellationToken);
        }
    }
}
