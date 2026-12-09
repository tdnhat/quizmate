using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions.Queries.QuizSessions
{
    /// <summary>Reads session results after the calling use case has checked access.</summary>
    internal interface IQuizSessionResultsReader : IFeatureService
    {
        Task<QuizSessionResultResponse> GetAsync(int sessionId, CancellationToken cancellationToken);
    }
}
