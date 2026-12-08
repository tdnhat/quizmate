using System.Linq.Expressions;
using QuizMate.Domain.Entities;

namespace QuizMate.Domain.Repositories
{
    public interface IQuizSessionRepository
    {
        Task<T?> FindByIdAsync<T>(int id, Expression<Func<QuizSession, T>> selection, CancellationToken cancellationToken);
        Task<T?> FindByJoinCodeAsync<T>(string joinCode, Expression<Func<QuizSession, T>> selection, CancellationToken cancellationToken);

        /// <summary>The host's sessions, newest first.</summary>
        Task<List<T>> ListByHostAsync<T>(int hostId, Expression<Func<QuizSession, T>> selection, CancellationToken cancellationToken);

        /// <summary>Loads a tracked session with its quiz's questions and answers, or null.</summary>
        Task<QuizSession?> GetLiveAsync(int id, CancellationToken cancellationToken);

        /// <summary>Loads a tracked session without related data, or null.</summary>
        Task<QuizSession?> GetForUpdateAsync(int id, CancellationToken cancellationToken);

        /// <summary>Loads a tracked participant with its user, or null.</summary>
        Task<QuizSessionParticipant?> GetParticipantAsync(int sessionId, int userId, CancellationToken cancellationToken);

        /// <summary>Loads the tracked participant using <paramref name="connectionId"/>, with its user, or null.</summary>
        Task<QuizSessionParticipant?> GetParticipantByConnectionAsync(int userId, string connectionId, CancellationToken cancellationToken);

        Task<bool> HasAnsweredAsync(int sessionId, int participantId, int questionId, CancellationToken cancellationToken);

        void Add(QuizSession session);
        void AddParticipant(QuizSessionParticipant participant);
        void AddAnswer(QuizSessionAnswer answer);
    }
}
