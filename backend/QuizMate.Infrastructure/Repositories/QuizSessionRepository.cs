using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories
{
    public class QuizSessionRepository(ApplicationDbContext context) : IQuizSessionRepository
    {
        public Task<T?> FindByIdAsync<T>(string id, Expression<Func<QuizSession, T>> selection, CancellationToken cancellationToken) =>
            context.QuizSessions.AsNoTracking().Where(s => s.Id == id).Select(selection).FirstOrDefaultAsync(cancellationToken);

        public Task<T?> FindByJoinCodeAsync<T>(string joinCode, Expression<Func<QuizSession, T>> selection, CancellationToken cancellationToken) =>
            context.QuizSessions.AsNoTracking().Where(s => s.JoinCode == joinCode).Select(selection).FirstOrDefaultAsync(cancellationToken);

        public Task<List<T>> ListByHostAsync<T>(string hostId, Expression<Func<QuizSession, T>> selection, CancellationToken cancellationToken) =>
            context.QuizSessions.AsNoTracking()
                .Where(s => s.HostId == hostId)
                .OrderByDescending(s => s.CreatedAt)
                .Select(selection)
                .ToListAsync(cancellationToken);

        // Same includes as before the migration, so questions come back in the same order
        public Task<QuizSession?> GetLiveAsync(string id, CancellationToken cancellationToken) =>
            context.QuizSessions
                .Include(s => s.Quiz)
                    .ThenInclude(q => q.Questions)
                        .ThenInclude(q => q.Answers)
                .FirstOrDefaultAsync(s => s.Id == id, cancellationToken);

        public Task<QuizSession?> GetForUpdateAsync(string id, CancellationToken cancellationToken) =>
            context.QuizSessions.FirstOrDefaultAsync(s => s.Id == id, cancellationToken);

        public Task<QuizSessionParticipant?> GetParticipantAsync(string sessionId, string userId, CancellationToken cancellationToken) =>
            context.QuizSessionParticipants
                .Include(p => p.User)
                .FirstOrDefaultAsync(p => p.QuizSessionId == sessionId && p.UserId == userId, cancellationToken);

        public Task<QuizSessionParticipant?> GetParticipantByConnectionAsync(string userId, string connectionId, CancellationToken cancellationToken) =>
            context.QuizSessionParticipants
                .Include(p => p.User)
                .FirstOrDefaultAsync(p => p.UserId == userId && p.ConnectionId == connectionId, cancellationToken);

        public Task<bool> HasAnsweredAsync(string sessionId, string participantId, string questionId, CancellationToken cancellationToken) =>
            context.QuizSessionAnswers.AnyAsync(a =>
                a.QuizSessionId == sessionId && a.ParticipantId == participantId && a.QuestionId == questionId, cancellationToken);

        public void Add(QuizSession session) => context.QuizSessions.Add(session);

        public void AddParticipant(QuizSessionParticipant participant) => context.QuizSessionParticipants.Add(participant);

        public void AddAnswer(QuizSessionAnswer answer) => context.QuizSessionAnswers.Add(answer);
    }
}
