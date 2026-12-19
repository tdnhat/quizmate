using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.QuizSessions.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.QuizSessions
{
    public sealed class QuizSessionParticipantRepository
        : Repository<QuizSessionParticipant>, IQuizSessionParticipantRepository
    {
        public QuizSessionParticipantRepository(IDbFactory<ApplicationDbContext> dbFactory)
            : base(dbFactory)
        {
        }

        public Task<QuizSessionParticipant?> FindBySessionAndUserAsync(int sessionId, int userId, CancellationToken cancellationToken) =>
            DbSet.Include(participant => participant.User)
                .FirstOrDefaultAsync(participant => participant.QuizSessionId == sessionId && participant.UserId == userId, cancellationToken);

        public Task<QuizSessionParticipant?> FindBySessionAndGuestAsync(int sessionId, Guid guestId, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(participant => participant.QuizSessionId == sessionId && participant.GuestId == guestId, cancellationToken);

        public Task<QuizSessionParticipant?> FindByConnectionAsync(int userId, string connectionId, CancellationToken cancellationToken) =>
            DbSet.Include(participant => participant.User)
                .FirstOrDefaultAsync(participant => participant.UserId == userId && participant.ConnectionId == connectionId, cancellationToken);

        public Task<QuizSessionParticipant?> FindByGuestConnectionAsync(Guid guestId, string connectionId, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(participant => participant.GuestId == guestId && participant.ConnectionId == connectionId, cancellationToken);

        public Task<bool> HasAnsweredAsync(int sessionId, int participantId, int questionId, CancellationToken cancellationToken) =>
            DbFactory.Set<QuizSessionAnswer>().AnyAsync(answer =>
                answer.QuizSessionId == sessionId && answer.ParticipantId == participantId && answer.QuestionId == questionId, cancellationToken);

        public Task<QuizSessionAnswer?> FindAnswerAsync(int sessionId, int participantId, int questionId, CancellationToken cancellationToken) =>
            DbFactory.Set<QuizSessionAnswer>()
                .AsNoTracking()
                .FirstOrDefaultAsync(answer =>
                    answer.QuizSessionId == sessionId && answer.ParticipantId == participantId && answer.QuestionId == questionId, cancellationToken);
    }
}
