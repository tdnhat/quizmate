using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Classrooms;
using QuizMate.Application.Common;
using QuizMate.Contracts.Assignments.Requests;
using QuizMate.Contracts.Assignments.Responses;
using QuizMate.Contracts.Common;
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

        public AssignmentQueryService(IAssignmentRepository assignmentRepo
            , IClassroomMemberRepository classroomMemberRepo
            , IResultRepository resultRepo
            , IClassroomPermissionChecker classroomPermissionChecker
            , ICurrentUser currentUser)
        {
            _assignmentRepo = assignmentRepo;
            _classroomMemberRepo = classroomMemberRepo;
            _resultRepo = resultRepo;
            _classroomPermissionChecker = classroomPermissionChecker;
            _currentUser = currentUser;
        }

        public async Task<PagingResult<AssignmentResponse>> ListByClassroomAsync(int classroomId
            , ListAssignmentsRequest request
            , CancellationToken cancellationToken)
        {
            var classroom = await _classroomPermissionChecker.EnsureCanAccessAsync(classroomId, cancellationToken);
            var isManager = _currentUser.IsAdmin || classroom.IsOwnedBy(_currentUser.Id);
            var callerId = _currentUser.Id;

            var query = _assignmentRepo.GetQuery(assignment => assignment.ClassroomId == classroomId)
                .AsNoTracking();

            if (!isManager)
            {
                query = FilterTargetedToStudent(query, callerId);
            }

            var page = await ApplyFiltersAndPageAsync(query, request, cancellationToken);
            if (!isManager)
            {
                HideTargetStudents(page.Items);
            }

            return page;
        }

        public async Task<PagingResult<AssignmentResponse>> ListMineAsync(ListAssignmentsRequest request, CancellationToken cancellationToken)
        {
            var studentId = _currentUser.Id;
            var query = _assignmentRepo.GetActiveByStudentQuery(studentId)
                .AsNoTracking();

            query = FilterTargetedToStudent(query, studentId);
            var page = await ApplyFiltersAndPageAsync(query, request, cancellationToken);
            HideTargetStudents(page.Items);
            return page;
        }

        public async Task<AssignmentResponse> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            var assignment = await _assignmentRepo.GetQuery(candidate => candidate.Id == id)
                    .AsNoTracking()
                    .Select(AssignmentResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Assignment not found.");

            var classroom = await _classroomPermissionChecker.EnsureCanAccessAsync(assignment.ClassroomId, cancellationToken);
            var isManager = _currentUser.IsAdmin || classroom.IsOwnedBy(_currentUser.Id);
            if (!isManager)
            {
                var visible = await FilterTargetedToStudent(
                        _assignmentRepo.GetQuery(candidate => candidate.Id == id), _currentUser.Id)
                    .AnyAsync(cancellationToken);
                if (!visible)
                {
                    throw new NotFoundException("Assignment not found.");
                }

                HideTargetStudents([assignment]);
            }

            return assignment;
        }

        // Students see that they are targeted, not which classmates are.
        private static void HideTargetStudents(IEnumerable<AssignmentResponse> assignments)
        {
            foreach (var assignment in assignments)
            {
                assignment.TargetStudentIds = [];
            }
        }

        public async Task<List<AssignmentSubmissionSummaryResponse>> GetSubmissionsAsync(int assignmentId, CancellationToken cancellationToken)
        {
            var assignment = await _assignmentRepo.GetWithTargetsAsync(assignmentId, cancellationToken)
                ?? throw new NotFoundException("Assignment not found.");

            await _classroomPermissionChecker.EnsureCanManageAsync(assignment.ClassroomId, cancellationToken);

            var activeMembers = await _classroomMemberRepo.GetActiveByClassroomQuery(assignment.ClassroomId)
                .AsNoTracking()
                .Select(member => new
                {
                    member.StudentId,
                    UserName = member.Student.UserName ?? string.Empty,
                    member.Student.DisplayName,
                })
                .OrderBy(member => member.DisplayName)
                .ThenBy(member => member.StudentId)
                .ToListAsync(cancellationToken);

            var targetedIds = ResolveTargetedStudentIds(assignment, activeMembers.Select(member => member.StudentId));

            var results = await _resultRepo.GetByAssignmentQuery(assignmentId)
                .AsNoTracking()
                .Select(result => new
                {
                    result.UserId,
                    result.Score,
                    result.MaxScore,
                    result.AttemptedAt,
                })
                .ToListAsync(cancellationToken);

            var resultsByStudent = results.GroupBy(result => result.UserId)
                .ToDictionary(group => group.Key, group => group.ToList());

            var summaries = new List<AssignmentSubmissionSummaryResponse>();
            foreach (var member in activeMembers.Where(member => targetedIds.Contains(member.StudentId)))
            {
                if (!resultsByStudent.TryGetValue(member.StudentId, out var studentResults) || studentResults.Count == 0)
                {
                    summaries.Add(new AssignmentSubmissionSummaryResponse
                    {
                        StudentId = member.StudentId,
                        UserName = member.UserName,
                        DisplayName = member.DisplayName,
                        AttemptCount = 0,
                        SubmissionStatus = "NotStarted",
                    });
                    continue;
                }

                var best = studentResults
                    .OrderByDescending(result => result.MaxScore > 0 ? result.Score / result.MaxScore : 0m)
                    .ThenByDescending(result => result.Score)
                    .First();
                var lastSubmittedAt = studentResults.Max(result => result.AttemptedAt);
                var isLate = assignment.DueAt.HasValue && lastSubmittedAt > assignment.DueAt.Value;

                summaries.Add(new AssignmentSubmissionSummaryResponse
                {
                    StudentId = member.StudentId,
                    UserName = member.UserName,
                    DisplayName = member.DisplayName,
                    AttemptCount = studentResults.Count,
                    BestScore = best.Score,
                    MaxScore = best.MaxScore,
                    BestPassRate = best.MaxScore > 0 ? (double)(best.Score / best.MaxScore) : 0d,
                    LastSubmittedAt = lastSubmittedAt,
                    IsLate = isLate,
                    SubmissionStatus = isLate ? "Late" : "Submitted",
                });
            }

            return summaries;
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
            var targetedByAssignment = assignmentRows.ToDictionary(row => row.Column.AssignmentId, row => row.TargetType switch
            {
                AssignmentTargetType.Group => row.GroupStudentIds.ToHashSet(),
                AssignmentTargetType.SelectedStudents => row.TargetStudentIds.ToHashSet(),
                _ => (HashSet<int>?)null,
            });

            var students = await _classroomMemberRepo.GetActiveByClassroomQuery(classroomId)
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

            var assignmentIds = assignments.Select(column => column.AssignmentId).ToList();
            var results = assignmentIds.Count == 0
                ? []
                : await _resultRepo.GetByAssignmentsQuery(assignmentIds)
                    .AsNoTracking()
                    .Select(result => new
                    {
                        AssignmentId = result.AssignmentId!.Value,
                        result.UserId,
                        result.Score,
                        result.MaxScore,
                        result.AttemptedAt,
                    })
                    .ToListAsync(cancellationToken);

            var dueByAssignment = assignments.ToDictionary(column => column.AssignmentId, column => column.DueAt);
            var lookup = results
                .GroupBy(result => (result.UserId, result.AssignmentId))
                .ToDictionary(group => group.Key, group => group.ToList());

            var rows = students.Select(student =>
            {
                var cells = assignments.Select(column =>
                {
                    if (!lookup.TryGetValue((student.StudentId, column.AssignmentId), out var attempts) || attempts.Count == 0)
                    {
                        var targeted = targetedByAssignment[column.AssignmentId];
                        return new GradebookCell
                        {
                            AssignmentId = column.AssignmentId,
                            AttemptCount = 0,
                            SubmissionStatus = targeted == null || targeted.Contains(student.StudentId) ? "NotStarted" : "NotAssigned",
                        };
                    }

                    var best = attempts
                        .OrderByDescending(attempt => attempt.MaxScore > 0 ? attempt.Score / attempt.MaxScore : 0m)
                        .First();
                    var dueAt = dueByAssignment[column.AssignmentId];
                    var isLate = dueAt.HasValue && attempts.Max(attempt => attempt.AttemptedAt) > dueAt.Value;

                    return new GradebookCell
                    {
                        AssignmentId = column.AssignmentId,
                        AttemptCount = attempts.Count,
                        BestScore = best.Score,
                        MaxScore = best.MaxScore,
                        BestPassRate = best.MaxScore > 0 ? (double)(best.Score / best.MaxScore) : 0d,
                        SubmissionStatus = isLate ? "Late" : "Submitted",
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

        private static IQueryable<Assignment> FilterTargetedToStudent(IQueryable<Assignment> query, int studentId) =>
            query.Where(assignment =>
                assignment.TargetType == AssignmentTargetType.WholeClass
                || (assignment.TargetType == AssignmentTargetType.SelectedStudents && assignment.TargetStudentIds.Contains(studentId))
                || (assignment.TargetType == AssignmentTargetType.Group
                    && assignment.TargetGroup != null
                    && assignment.TargetGroup.GroupMembers.Any(member => member.StudentId == studentId)));

        private static HashSet<int> ResolveTargetedStudentIds(Assignment assignment, IEnumerable<int> allActiveStudentIds) =>
            assignment.TargetType switch
            {
                AssignmentTargetType.Group => assignment.TargetGroup?.GroupMembers
                    .Select(member => member.StudentId)
                    .ToHashSet() ?? [],
                AssignmentTargetType.SelectedStudents => assignment.TargetStudentIds.ToHashSet(),
                _ => allActiveStudentIds.ToHashSet(),
            };

        private static Task<PagingResult<AssignmentResponse>> ApplyFiltersAndPageAsync(IQueryable<Assignment> query
            , ListAssignmentsRequest request
            , CancellationToken cancellationToken)
        {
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

            return query
                .OrderByDescending(assignment => assignment.CreatedAt)
                .ThenBy(assignment => assignment.Id)
                .Select(AssignmentResponse.GetSelection())
                .ToPagingResultAsync(request, cancellationToken);
        }
    }
}
