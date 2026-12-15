using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.QuizSessions.Entities;

namespace QuizMate.Domain.QuizSessions.Repositories
{
    public interface IQuizSessionRepository : IRepository<QuizSession>
    {
        Task<QuizSession?> FindWithPublicationAsync(int id, CancellationToken cancellationToken);

        Task<QuizSession?> FindLiveAsync(int id, CancellationToken cancellationToken);

        Task<QuizSession?> FindForAnswerSubmissionAsync(int id, CancellationToken cancellationToken);

        /// <summary>The publication's question at a position counted from 0, with its answers, untracked.</summary>
        Task<Question?> FindPublishedQuestionAtAsync(int publishedId, int position, CancellationToken cancellationToken);

        /// <summary>One question of the publication with its answers, untracked.</summary>
        Task<Question?> FindPublishedQuestionAsync(int publishedId, int questionId, CancellationToken cancellationToken);

        /// <summary>The question's place in its publication, counted from 0, in the order the session plays them.</summary>
        Task<int> GetQuestionPositionAsync(Question question, CancellationToken cancellationToken);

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
