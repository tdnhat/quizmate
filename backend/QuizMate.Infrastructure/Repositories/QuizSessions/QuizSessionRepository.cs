using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.QuizSessions.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.QuizSessions
{
    public sealed class QuizSessionRepository
        : Repository<QuizSession>, IQuizSessionRepository
    {
        public QuizSessionRepository(IDbFactory<ApplicationDbContext> dbFactory)
            : base(dbFactory)
        {
        }

        // Same includes as before the migration, so questions come back in the same order
        public Task<QuizSession?> FindLiveAsync(int id, CancellationToken cancellationToken) =>
            DbSet
                .AsSplitQuery()
                .Include(s => s.Quiz)
                    .ThenInclude(q => q.Questions)
                        .ThenInclude(q => q.Answers)
                .FirstOrDefaultAsync(s => s.Id == id, cancellationToken);

        // One UPDATE re-checks the status, so a session the host ends or starts meanwhile is left alone
        public Task<int> CompleteAbandonedAsync(DateTime waitingCreatedBefore
            , DateTime activeStartedBefore
            , DateTime now
            , CancellationToken cancellationToken) =>
            DbSet
                .Where(s => (s.Status == QuizSession.Waiting && s.CreatedAt < waitingCreatedBefore)
                    || (s.Status == QuizSession.Active && s.StartedAt < activeStartedBefore))
                .ExecuteUpdateAsync(setters => setters
                        .SetProperty(s => s.Status, QuizSession.Completed)
                        .SetProperty(s => s.EndedAt, (DateTime?)now),
                    cancellationToken);
    }
}
