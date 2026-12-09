using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories
{
    public class QuizSessionRepository(IDbFactory<ApplicationDbContext> dbFactory)
        : Repository<QuizSession>(dbFactory), IQuizSessionRepository
    {
        private ApplicationDbContext Context => dbFactory.DbContext;

        public Task<T?> FindByIdAsync<T>(int id, Expression<Func<QuizSession, T>> selection, CancellationToken cancellationToken, Expression<Func<QuizSession, bool>>? scope = null)
        {
            var sessions = DbSet.AsNoTracking().Where(s => s.Id == id);
            if (scope != null)
            {
                sessions = sessions.Where(scope);
            }
            return sessions.Select(selection).FirstOrDefaultAsync(cancellationToken);
        }

        public Task<T?> FindByJoinCodeAsync<T>(string joinCode, Expression<Func<QuizSession, T>> selection, CancellationToken cancellationToken) =>
            DbSet.AsNoTracking().Where(s => s.JoinCode == joinCode).Select(selection).FirstOrDefaultAsync(cancellationToken);

        public Task<List<T>> ListByHostAsync<T>(int hostId, Expression<Func<QuizSession, T>> selection, CancellationToken cancellationToken) =>
            DbSet.AsNoTracking()
                .Where(s => s.HostId == hostId)
                .OrderByDescending(s => s.CreatedAt)
                .Select(selection)
                .ToListAsync(cancellationToken);

        // Same includes as before the migration, so questions come back in the same order
        public Task<QuizSession?> GetLiveAsync(int id, CancellationToken cancellationToken) =>
            DbSet
                .AsSplitQuery()
                .Include(s => s.Quiz)
                    .ThenInclude(q => q.Questions)
                        .ThenInclude(q => q.Answers)
                .FirstOrDefaultAsync(s => s.Id == id, cancellationToken);

        public Task<QuizSession?> GetForUpdateAsync(int id, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(s => s.Id == id, cancellationToken);

        public Task<QuizSessionParticipant?> GetParticipantAsync(int sessionId, int userId, CancellationToken cancellationToken) =>
            Context.QuizSessionParticipants
                .Include(p => p.User)
                .FirstOrDefaultAsync(p => p.QuizSessionId == sessionId && p.UserId == userId, cancellationToken);

        public Task<QuizSessionParticipant?> GetParticipantByConnectionAsync(int userId, string connectionId, CancellationToken cancellationToken) =>
            Context.QuizSessionParticipants
                .Include(p => p.User)
                .FirstOrDefaultAsync(p => p.UserId == userId && p.ConnectionId == connectionId, cancellationToken);

        public void AddParticipant(QuizSessionParticipant participant) => Context.QuizSessionParticipants.Add(participant);

        public void AddAnswer(QuizSessionAnswer answer) => Context.QuizSessionAnswers.Add(answer);
    }
}
