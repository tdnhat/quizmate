using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions
{
    internal interface IQuizSessionResultsProvider : IFeatureService
    {
        Task<QuizSessionResultResponse> GetAsync(int sessionId, CancellationToken cancellationToken);
    }
}
