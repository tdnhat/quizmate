using QuizMate.Domain.Common;
using QuizMate.Domain.QuizSessions.Entities;

namespace QuizMate.Domain.QuizSessions.Repositories
{
    public interface IQuizSessionRepository : IRepository<QuizSession>
    {
        /// <summary>Loads a tracked session with its quiz's questions and answers, or null.</summary>
        Task<QuizSession?> GetLiveAsync(int id, CancellationToken cancellationToken);

        /// <summary>Loads a tracked participant with its user, or null.</summary>
        Task<QuizSessionParticipant?> GetParticipantAsync(int sessionId, int userId, CancellationToken cancellationToken);

        /// <summary>Loads the tracked participant using <paramref name="connectionId"/>, with its user, or null.</summary>
        Task<QuizSessionParticipant?> GetParticipantByConnectionAsync(int userId, string connectionId, CancellationToken cancellationToken);

        /// <summary>
        /// Completes, in one update, every session still Waiting that was created before <paramref name="waitingCreatedBefore"/>
        /// and every session still Active that started before <paramref name="activeStartedBefore"/>, ending them at
        /// <paramref name="now"/>. Returns how many sessions it completed.
        /// </summary>
        Task<int> CompleteAbandonedAsync(DateTime waitingCreatedBefore
            , DateTime activeStartedBefore
            , DateTime now
            , CancellationToken cancellationToken);

        void AddParticipant(QuizSessionParticipant participant);
        void AddAnswer(QuizSessionAnswer answer);
    }
}
