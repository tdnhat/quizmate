using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Realtime
{
    public interface IQuizPublishRealtimePusher : IRealtimePusher
    {
        Task PushOutcomeAsync(int userId
            , string? connectionId
            , QuizPublishResponse outcome
            , CancellationToken cancellationToken = default);
    }
}
