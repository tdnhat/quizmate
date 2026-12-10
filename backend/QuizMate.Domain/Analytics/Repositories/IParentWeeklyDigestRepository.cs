using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Analytics.Repositories
{
    public interface IParentWeeklyDigestRepository : IRepository<ParentWeeklyDigest>
    {
        Task<ParentWeeklyDigest?> FindByIdAsync(int id, CancellationToken cancellationToken);

        Task<bool> ExistsForWeekAsync(int parentId, int studentId, DateTime weekStartUtc, CancellationToken cancellationToken);
    }
}
