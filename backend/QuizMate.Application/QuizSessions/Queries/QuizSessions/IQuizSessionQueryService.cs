using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions.Queries.QuizSessions
{
    internal interface IQuizSessionQueryService : IFeatureService
    {
        Task<QuizSessionDetailsResponse> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<QuizSessionJoinInfoResponse> GetByJoinCodeAsync(string joinCode, CancellationToken cancellationToken);

        Task<List<HostedQuizSessionResponse>> ListHostedAsync(CancellationToken cancellationToken);

        Task<QuizSessionResultResponse> GetResultsAsync(int id, CancellationToken cancellationToken);

        Task<QuizSessionReportResponse> GetReportAsync(int id, CancellationToken cancellationToken);
    }
}
