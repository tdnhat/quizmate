using QuizMate.Domain.Common;
using QuizMate.Domain.QuizSessions.Entities;

namespace QuizMate.Domain.QuizSessions.Repositories
{
    public interface IQuizSessionRepository : IRepository<QuizSession>
    {
        /// <summary>Loads a tracked session with its quiz's questions and answers, or null.</summary>
        Task<QuizSession?> FindLiveAsync(int id, CancellationToken cancellationToken);

        /// <summary>
        /// Completes, in one update, every session still Waiting that was created before <paramref name="waitingCreatedBefore"/>
        /// and every session still Active that started before <paramref name="activeStartedBefore"/>, ending them at
        /// <paramref name="now"/>. Returns how many sessions it completed.
        /// </summary>
        Task<int> CompleteAbandonedAsync(DateTime waitingCreatedBefore
            , DateTime activeStartedBefore
            , DateTime now
            , CancellationToken cancellationToken);
    }
}
