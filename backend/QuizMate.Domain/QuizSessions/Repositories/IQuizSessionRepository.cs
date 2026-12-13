using QuizMate.Domain.Common;
using QuizMate.Domain.QuizSessions.Entities;

namespace QuizMate.Domain.QuizSessions.Repositories
{
    public interface IQuizSessionRepository : IRepository<QuizSession>
    {
        Task<QuizSession?> FindWithPublicationAsync(int id, CancellationToken cancellationToken);

        Task<QuizSession?> FindLiveAsync(int id, CancellationToken cancellationToken);

        Task<QuizSession?> FindForAnswerSubmissionAsync(int id, CancellationToken cancellationToken);

        Task<int> CompleteAbandonedAsync(DateTime waitingCreatedBefore
            , DateTime activeStartedBefore
            , DateTime now
            , CancellationToken cancellationToken);

        IQueryable<QuizSession> GetAccessibleByIdQuery(int id, int userId, bool isAdmin);

        IQueryable<QuizSession> GetByHostQuery(int hostId);

        Task<int> ClaimPendingAnalyticsAsync(int sessionId, CancellationToken cancellationToken);
        Task<QuizSession?> FindWithQuestionsAndAnswersAsync(int sessionId, CancellationToken cancellationToken);
    }
}
