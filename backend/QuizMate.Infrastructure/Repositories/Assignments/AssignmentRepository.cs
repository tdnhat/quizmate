using System.Linq.Expressions;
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
            DbSet.Where(IsTargetedToStudent(studentId))
                .Where(assignment => assignment.Mode == AssignmentMode.Exam
                    && assignment.Classroom.Members.Any(member => member.StudentId == studentId
                        && member.Status == ClassroomMemberStatus.Active));

        public IQueryable<Assignment> GetTargetedToStudentQuery(int studentId) =>
            DbSet.Where(IsTargetedToStudent(studentId));

        public IQueryable<Assignment> GetActiveTargetedByStudentQuery(int studentId) =>
            DbSet.Where(IsTargetedToStudent(studentId))
                .Where(assignment => !assignment.Classroom.IsArchived
                    && assignment.Classroom.Members.Any(member =>
                        member.StudentId == studentId && member.Status == ClassroomMemberStatus.Active));

        public IQueryable<Assignment> GetByClassroomQuery(int classroomId) =>
            DbSet.Where(assignment => assignment.ClassroomId == classroomId);

        public Task<int> CountPendingForStudentAsync(int studentId, DateTime now, CancellationToken cancellationToken) =>
            DbSet.Where(IsTargetedToStudent(studentId)).CountAsync(assignment =>
                assignment.Status == AssignmentStatus.Published
                && !assignment.Classroom.IsArchived
                && assignment.Classroom.Members.Any(member =>
                    member.StudentId == studentId && member.Status == ClassroomMemberStatus.Active)
                && (assignment.StartAt == null || assignment.StartAt <= now)
                && (assignment.DueAt == null || assignment.DueAt > now)
                && !assignment.Results.Any(result => result.UserId == studentId), cancellationToken);

        public Task<bool> HasResultsAsync(int assignmentId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(assignment => assignment.Id == assignmentId && assignment.Results.Any(), cancellationToken);

        // SQL form of Assignment.IsTargetedToStudent; keep the two in step.
        private static Expression<Func<Assignment, bool>> IsTargetedToStudent(int studentId) =>
            assignment => assignment.TargetType == AssignmentTargetType.WholeClass
                || (assignment.TargetType == AssignmentTargetType.SelectedStudents
                    && assignment.TargetStudentIds.Contains(studentId))
                || (assignment.TargetType == AssignmentTargetType.Group
                    && assignment.TargetGroup != null
                    && assignment.TargetGroup.GroupMembers.Any(member => member.StudentId == studentId));
    }
}
