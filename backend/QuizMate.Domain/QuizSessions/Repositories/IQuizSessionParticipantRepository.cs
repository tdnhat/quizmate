using QuizMate.Domain.Common;
using QuizMate.Domain.QuizSessions.Entities;

namespace QuizMate.Domain.QuizSessions.Repositories
{
    public interface IQuizSessionParticipantRepository : IRepository<QuizSessionParticipant>
    {
        Task<QuizSessionParticipant?> FindBySessionAndUserAsync(int sessionId, int userId, CancellationToken cancellationToken);

        Task<QuizSessionParticipant?> FindByConnectionAsync(int userId, string connectionId, CancellationToken cancellationToken);

        Task<bool> HasAnsweredAsync(int sessionId, int participantId, int questionId, CancellationToken cancellationToken);

        void AddAnswer(QuizSessionAnswer answer);
    }
}
