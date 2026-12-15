using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Assignments.Repositories
{
    public interface IAssignmentRepository : IRepository<Assignment>
    {
        Task<Assignment?> FindByIdAsync(int id, CancellationToken cancellationToken);

        Task<Assignment?> GetWithTargetsAsync(int id, CancellationToken cancellationToken);

        IQueryable<Assignment> GetExamsForStudentQuery(int studentId);

        /// <summary>Assignments that target the student, in any classroom. Callers add the classroom or ID filter.</summary>
        IQueryable<Assignment> GetTargetedToStudentQuery(int studentId);

        /// <summary>Assignments targeting the student in non-archived classrooms where they are an active member.</summary>
        IQueryable<Assignment> GetActiveTargetedByStudentQuery(int studentId);

        IQueryable<Assignment> GetByClassroomQuery(int classroomId);

        IQueryable<Assignment> GetPendingForStudentQuery(int studentId, DateTime now);

        Task<int> CountPendingForStudentAsync(int studentId, DateTime now, CancellationToken cancellationToken);

        Task<bool> HasResultsAsync(int assignmentId, CancellationToken cancellationToken);
    }
}
