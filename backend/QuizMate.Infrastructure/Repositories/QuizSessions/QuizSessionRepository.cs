using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.QuizSessions.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.QuizSessions
{
    public class QuizSessionRepository
        : Repository<QuizSession>, IQuizSessionRepository
    {
        private readonly IDbFactory<ApplicationDbContext> _dbFactory;

        public QuizSessionRepository(IDbFactory<ApplicationDbContext> dbFactory)
            : base(dbFactory)
        {
            _dbFactory = dbFactory;
        }

        private ApplicationDbContext Context => _dbFactory.DbContext;

        // Same includes as before the migration, so questions come back in the same order
        public Task<QuizSession?> GetLiveAsync(int id, CancellationToken cancellationToken) =>
            DbSet
                .AsSplitQuery()
                .Include(s => s.Quiz)
                    .ThenInclude(q => q.Questions)
                        .ThenInclude(q => q.Answers)
                .FirstOrDefaultAsync(s => s.Id == id, cancellationToken);

        public Task<QuizSessionParticipant?> GetParticipantAsync(int sessionId, int userId, CancellationToken cancellationToken) =>
            Context.QuizSessionParticipants
                .Include(p => p.User)
                .FirstOrDefaultAsync(p => p.QuizSessionId == sessionId && p.UserId == userId, cancellationToken);

        public Task<QuizSessionParticipant?> GetParticipantByConnectionAsync(int userId, string connectionId, CancellationToken cancellationToken) =>
            Context.QuizSessionParticipants
                .Include(p => p.User)
                .FirstOrDefaultAsync(p => p.UserId == userId && p.ConnectionId == connectionId, cancellationToken);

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

        public void AddParticipant(QuizSessionParticipant participant) => Context.QuizSessionParticipants.Add(participant);

        public void AddAnswer(QuizSessionAnswer answer) => Context.QuizSessionAnswers.Add(answer);
    }
}
