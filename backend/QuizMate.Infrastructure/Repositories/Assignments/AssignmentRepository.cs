using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Assignments
{
    public sealed class AssignmentRepository
        : Repository<Assignment>, IAssignmentRepository
    {
        public AssignmentRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<Assignment?> FindByIdAsync(int id, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(assignment => assignment.Id == id, cancellationToken);

        public Task<Assignment?> GetWithTargetsAsync(int id, CancellationToken cancellationToken) =>
            DbSet.Include(assignment => assignment.TargetGroup)
                .ThenInclude(group => group!.GroupMembers)
                .FirstOrDefaultAsync(assignment => assignment.Id == id, cancellationToken);

        public IQueryable<Assignment> GetExamsForStudentQuery(int studentId) =>
            DbSet.Where(assignment => assignment.Mode == AssignmentMode.Exam
                && assignment.Classroom.Members.Any(member => member.StudentId == studentId
                    && member.Status == ClassroomMemberStatus.Active)
                && (assignment.TargetType == AssignmentTargetType.WholeClass
                    || (assignment.TargetType == AssignmentTargetType.SelectedStudents
                        && assignment.TargetStudentIds.Contains(studentId))
                    || (assignment.TargetType == AssignmentTargetType.Group
                        && assignment.TargetGroup != null
                        && assignment.TargetGroup.GroupMembers.Any(member => member.StudentId == studentId))));

        public IQueryable<Assignment> GetActiveByStudentQuery(int studentId) =>
            DbSet.Where(assignment => !assignment.Classroom.IsArchived
                && assignment.Classroom.Members.Any(member =>
                    member.StudentId == studentId && member.Status == ClassroomMemberStatus.Active));

        public IQueryable<Assignment> GetByClassroomQuery(int classroomId) =>
            DbSet.Where(assignment => assignment.ClassroomId == classroomId);

        public Task<int> CountPendingForStudentAsync(int studentId, DateTime now, CancellationToken cancellationToken) =>
            DbSet.CountAsync(assignment =>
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
                && !assignment.Results.Any(result => result.UserId == studentId), cancellationToken);

        public Task<bool> HasResultsAsync(int assignmentId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(assignment => assignment.Id == assignmentId && assignment.Results.Any(), cancellationToken);
    }
}
