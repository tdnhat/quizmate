using QuizMate.Domain.Common;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Domain.Results.Repositories
{
    public interface IResultSubmissionKeyRepository : IRepository<ResultSubmissionKey>
    {
        Task<ResultSubmissionKey?> FindByUserAndClientIdAsync(
            int userId,
            Guid clientSubmissionId,
            CancellationToken cancellationToken = default);
    }
}
