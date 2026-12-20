using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;

namespace QuizMate.Application.Results.Queries.Results
{
    internal interface IResultQueryService : IFeatureService
    {
        Task<PagingResult<ResultSummaryResponse>> ListAllAsync(ListAllResultsRequest request, CancellationToken cancellationToken);

        Task<PagingResult<ResultSummaryResponse>> ListMineAsync(PagingRequest request, CancellationToken cancellationToken);

        Task<ResultResponse> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<ResultSubmissionStatusResponse> GetSubmissionStatusAsync(Guid clientSubmissionId, CancellationToken cancellationToken);
    }
}
