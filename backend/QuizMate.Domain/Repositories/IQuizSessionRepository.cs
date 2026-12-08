using System.Linq.Expressions;
using QuizMate.Domain.Entities;

namespace QuizMate.Domain.Repositories
{
    public interface IQuizSessionRepository
    {
        Task<T?> FindByIdAsync<T>(string id, Expression<Func<QuizSession, T>> selection, CancellationToken cancellationToken);
        Task<T?> FindByJoinCodeAsync<T>(string joinCode, Expression<Func<QuizSession, T>> selection, CancellationToken cancellationToken);

        /// <summary>The host's sessions, newest first.</summary>
        Task<List<T>> ListByHostAsync<T>(string hostId, Expression<Func<QuizSession, T>> selection, CancellationToken cancellationToken);

        /// <summary>Loads a tracked session with its quiz's questions and answers, or null.</summary>
        Task<QuizSession?> GetLiveAsync(string id, CancellationToken cancellationToken);

        /// <summary>Loads a tracked session without related data, or null.</summary>
        Task<QuizSession?> GetForUpdateAsync(string id, CancellationToken cancellationToken);

        /// <summary>Loads a tracked participant with its user, or null.</summary>
        Task<QuizSessionParticipant?> GetParticipantAsync(string sessionId, string userId, CancellationToken cancellationToken);

        /// <summary>Loads the tracked participant using <paramref name="connectionId"/>, with its user, or null.</summary>
        Task<QuizSessionParticipant?> GetParticipantByConnectionAsync(string userId, string connectionId, CancellationToken cancellationToken);

        Task<bool> HasAnsweredAsync(string sessionId, string participantId, string questionId, CancellationToken cancellationToken);

        void Add(QuizSession session);
        void AddParticipant(QuizSessionParticipant participant);
        void AddAnswer(QuizSessionAnswer answer);
    }
}
