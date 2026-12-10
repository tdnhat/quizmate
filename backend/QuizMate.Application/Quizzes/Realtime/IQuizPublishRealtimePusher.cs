using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Realtime
{
    public interface IQuizPublishRealtimePusher
    {
        /// <summary>Tells the connection that asked to publish how it ended. Transport failures are logged, not thrown.</summary>
        Task PushOutcomeAsync(int userId
            , string? connectionId
            , QuizPublishResponse outcome
            , CancellationToken cancellationToken = default);
    }
}
