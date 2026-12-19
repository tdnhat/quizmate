using QuizMate.Domain.Common;
using QuizMate.Domain.QuizSessions.Entities;

namespace QuizMate.Domain.QuizSessions.Repositories
{
    public interface IQuizSessionParticipantRepository : IRepository<QuizSessionParticipant>
    {
        Task<QuizSessionParticipant?> FindBySessionAndUserAsync(int sessionId, int userId, CancellationToken cancellationToken);

        Task<QuizSessionParticipant?> FindBySessionAndGuestAsync(int sessionId, Guid guestId, CancellationToken cancellationToken);

        Task<QuizSessionParticipant?> FindByConnectionAsync(int userId, string connectionId, CancellationToken cancellationToken);

        Task<QuizSessionParticipant?> FindByGuestConnectionAsync(Guid guestId, string connectionId, CancellationToken cancellationToken);

        Task<bool> HasAnsweredAsync(int sessionId, int participantId, int questionId, CancellationToken cancellationToken);

        Task<QuizSessionAnswer?> FindAnswerAsync(int sessionId, int participantId, int questionId, CancellationToken cancellationToken);
    }
}
