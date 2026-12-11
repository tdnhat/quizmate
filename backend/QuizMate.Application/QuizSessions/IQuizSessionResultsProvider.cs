using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions
{
    /// <summary>Reads session results after the calling use case has checked access.</summary>
    internal interface IQuizSessionResultsProvider : IFeatureService
    {
        Task<QuizSessionResultResponse> GetAsync(int sessionId, CancellationToken cancellationToken);
    }
}
