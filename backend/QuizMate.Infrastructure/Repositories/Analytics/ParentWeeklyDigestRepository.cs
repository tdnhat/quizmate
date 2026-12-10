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

        public Task<bool> ExistsForWeekAsync(int parentId
            , int studentId
            , DateTime weekStartUtc
            , CancellationToken cancellationToken) =>
            DbSet.AnyAsync(digest => digest.ParentId == parentId
                && digest.StudentId == studentId
                && digest.WeekStartUtc == weekStartUtc, cancellationToken);
    }
}
