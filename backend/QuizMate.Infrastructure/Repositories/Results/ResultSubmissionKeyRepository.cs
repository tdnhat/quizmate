using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Results.Entities;
using QuizMate.Domain.Results.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Results
{
    public sealed class ResultSubmissionKeyRepository
        : Repository<ResultSubmissionKey>, IResultSubmissionKeyRepository
    {
        public ResultSubmissionKeyRepository(IDbFactory<ApplicationDbContext> dbFactory)
            : base(dbFactory)
        {
        }

        public Task<ResultSubmissionKey?> FindByUserAndClientIdAsync(
            int userId,
            Guid clientSubmissionId,
            CancellationToken cancellationToken = default) =>
            DbSet.AsNoTracking()
                .FirstOrDefaultAsync(
                    key => key.UserId == userId && key.ClientSubmissionId == clientSubmissionId,
                    cancellationToken);
    }
}
