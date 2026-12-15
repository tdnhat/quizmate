using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Email.Entities;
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

        public async Task<List<(int Id, int ParentId, int StudentId)>> GetUndeliveredWithActivityAsync(DateTime weekStartUtc
            , IReadOnlyCollection<int> parentIds
            , IReadOnlyCollection<int> studentIds
            , CancellationToken cancellationToken)
        {
            var emails = DbFactory.Set<OutboundEmail>();
            var digests = await DbSet.AsNoTracking()
                .Where(digest => digest.WeekStartUtc == weekStartUtc
                    && parentIds.Contains(digest.ParentId)
                    && studentIds.Contains(digest.StudentId)
                    && (digest.QuizzesCompleted > 0 || digest.AssignmentsCompleted > 0 || digest.TotalStudySeconds > 0)
                    && !emails.Any(email => email.TemplateKey == ParentWeeklyDigest.EmailKeyPrefix + digest.Id.ToString()))
                .OrderBy(digest => digest.Id)
                .Select(digest => new { digest.Id, digest.ParentId, digest.StudentId })
                .ToListAsync(cancellationToken);
            return digests.Select(digest => (digest.Id, digest.ParentId, digest.StudentId)).ToList();
        }
    }
}
