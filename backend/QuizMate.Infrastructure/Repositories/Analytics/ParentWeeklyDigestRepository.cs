using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Analytics
{
    public sealed class ParentWeeklyDigestRepository
        : Repository<ParentWeeklyDigest>, IParentWeeklyDigestRepository
    {
        public ParentWeeklyDigestRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<ParentWeeklyDigest?> FindByIdAsync(int id, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(digest => digest.Id == id, cancellationToken);

        public async Task<HashSet<(int ParentId, int StudentId)>> GetExistingPairsForWeekAsync(DateTime weekStartUtc
            , IReadOnlyCollection<int> parentIds
            , CancellationToken cancellationToken)
        {
            var pairs = await DbSet.AsNoTracking()
                .Where(digest => digest.WeekStartUtc == weekStartUtc && parentIds.Contains(digest.ParentId))
                .Select(digest => new { digest.ParentId, digest.StudentId })
                .ToListAsync(cancellationToken);
            return pairs.Select(pair => (pair.ParentId, pair.StudentId)).ToHashSet();
        }
    }
}
