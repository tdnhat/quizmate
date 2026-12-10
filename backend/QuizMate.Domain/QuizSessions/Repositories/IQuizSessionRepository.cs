using QuizMate.Domain.Common;
using QuizMate.Domain.QuizSessions.Entities;

namespace QuizMate.Domain.QuizSessions.Repositories
{
    public interface IQuizSessionRepository : IRepository<QuizSession>
    {
        Task<QuizSession?> FindWithPublicationAsync(int id, CancellationToken cancellationToken);

        /// <summary>Loads a tracked session with its quiz's questions and answers, or null.</summary>
        Task<QuizSession?> FindLiveAsync(int id, CancellationToken cancellationToken);

        /// <summary>Loads the live session while holding a shared row lock until the caller's transaction ends.</summary>
        Task<QuizSession?> FindForAnswerSubmissionAsync(int id, CancellationToken cancellationToken);

        /// <summary>Completes sessions that still meet the timeout criteria in a single update.</summary>
        Task<int> CompleteAbandonedAsync(DateTime waitingCreatedBefore
            , DateTime activeStartedBefore
            , DateTime now
            , CancellationToken cancellationToken);
    }
}
