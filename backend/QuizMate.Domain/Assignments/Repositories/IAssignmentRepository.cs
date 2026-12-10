using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Assignments.Repositories
{
    public interface IAssignmentRepository : IRepository<Assignment>
    {
        Task<Assignment?> FindByIdAsync(int id, CancellationToken cancellationToken);

        Task<Assignment?> GetWithTargetsAsync(int id, CancellationToken cancellationToken);
    }
}
