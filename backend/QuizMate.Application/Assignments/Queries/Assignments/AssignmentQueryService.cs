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
        private readonly IAssignmentRepository _assignmentRepository;
        private readonly IClassroomMemberRepository _memberRepository;
        private readonly IResultRepository _resultRepository;
        private readonly IClassroomPermissionChecker _classroomPermissions;
        private readonly ICurrentUser _currentUser;

        public AssignmentQueryService(IAssignmentRepository assignmentRepository
            , IClassroomMemberRepository memberRepository
            , IResultRepository resultRepository
            , IClassroomPermissionChecker classroomPermissions
            , ICurrentUser currentUser)
        {
            _assignmentRepository = assignmentRepository;
            _memberRepository = memberRepository;
            _resultRepository = resultRepository;
            _classroomPermissions = classroomPermissions;
            _currentUser = currentUser;
        }

        public async Task<PagingResult<AssignmentResponse>> ListByClassroomAsync(int classroomId
            , ListAssignmentsRequest request
            , CancellationToken cancellationToken)
        {
            var classroom = await _classroomPermissions.EnsureCanAccessAsync(classroomId, cancellationToken);
            var isManager = _currentUser.IsAdmin || classroom.IsOwnedBy(_currentUser.Id);
            var callerId = _currentUser.Id;

            var query = _assignmentRepository.GetQuery(assignment => assignment.ClassroomId == classroomId)
                .AsNoTracking();

            if (!isManager)
            {
                query = FilterTargetedToStudent(query, callerId);
            }

            return await ApplyFiltersAndPageAsync(query, request, cancellationToken);
        }

        public Task<PagingResult<AssignmentResponse>> ListMineAsync(ListAssignmentsRequest request, CancellationToken cancellationToken)
        {
            var studentId = _currentUser.Id;
            var query = _assignmentRepository.GetQuery(assignment =>
                    !assignment.Classroom.IsArchived
                    && assignment.Classroom.Members.Any(member =>
                        member.StudentId == studentId && member.Status == ClassroomMemberStatus.Active))
                .AsNoTracking();

            query = FilterTargetedToStudent(query, studentId);
            return ApplyFiltersAndPageAsync(query, request, cancellationToken);
        }

        public async Task<AssignmentResponse> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            var assignment = await _assignmentRepository.GetQuery(candidate => candidate.Id == id)
                    .AsNoTracking()
                    .Select(AssignmentResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Assignment not found.");

            var classroom = await _classroomPermissions.EnsureCanAccessAsync(assignment.ClassroomId, cancellationToken);
            var isManager = _currentUser.IsAdmin || classroom.IsOwnedBy(_currentUser.Id);
            if (!isManager)
            {
                var visible = await FilterTargetedToStudent(
                        _assignmentRepository.GetQuery(candidate => candidate.Id == id), _currentUser.Id)
                    .AnyAsync(cancellationToken);
                if (!visible)
                {
                    throw new NotFoundException("Assignment not found.");
                }
            }

            return assignment;
        }

        public async Task<List<AssignmentSubmissionSummaryResponse>> GetSubmissionsAsync(int assignmentId, CancellationToken cancellationToken)
        {
            var assignment = await _assignmentRepository.GetWithTargetsAsync(assignmentId, cancellationToken)
                ?? throw new NotFoundException("Assignment not found.");

            await _classroomPermissions.EnsureCanManageAsync(assignment.ClassroomId, cancellationToken);

            var activeMembers = await _memberRepository.GetQuery(member =>
                    member.ClassroomId == assignment.ClassroomId && member.Status == ClassroomMemberStatus.Active)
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

            var results = await _resultRepository.GetQuery(result => result.AssignmentId == assignmentId)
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
            await _classroomPermissions.EnsureCanManageAsync(classroomId, cancellationToken);

            var assignments = await _assignmentRepository.GetQuery(assignment => assignment.ClassroomId == classroomId)
                .AsNoTracking()
                .OrderBy(assignment => assignment.CreatedAt)
                .ThenBy(assignment => assignment.Id)
                .Select(assignment => new GradebookAssignmentColumn
                {
                    AssignmentId = assignment.Id,
                    Title = assignment.Title,
                    DueAt = assignment.DueAt,
                    Mode = assignment.Mode.ToString(),
                })
                .ToListAsync(cancellationToken);

            var students = await _memberRepository.GetQuery(member =>
                    member.ClassroomId == classroomId && member.Status == ClassroomMemberStatus.Active)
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
                : await _resultRepository.GetQuery(result =>
                        result.AssignmentId.HasValue && assignmentIds.Contains(result.AssignmentId.Value))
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
                        return new GradebookCell
                        {
                            AssignmentId = column.AssignmentId,
                            AttemptCount = 0,
                            SubmissionStatus = "NotStarted",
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
