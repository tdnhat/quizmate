using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Assignments.Repositories
{
    public interface IAssignmentRepository : IRepository<Assignment>
    {
        Task<Assignment?> FindByIdAsync(int id, CancellationToken cancellationToken);

        Task<Assignment?> GetWithTargetsAsync(int id, CancellationToken cancellationToken);

        IQueryable<Assignment> GetExamsForStudentQuery(int studentId);

        IQueryable<Assignment> GetActiveByStudentQuery(int studentId);

        IQueryable<Assignment> GetByClassroomQuery(int classroomId);

        Task<int> CountPendingForStudentAsync(int studentId, DateTime now, CancellationToken cancellationToken);

        Task<bool> HasResultsAsync(int assignmentId, CancellationToken cancellationToken);
    }
}
