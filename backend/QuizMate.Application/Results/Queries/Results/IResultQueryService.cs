using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Results.Responses;

namespace QuizMate.Application.Results.Queries.Results
{
    internal interface IResultQueryService : IFeatureService
    {
        Task<PagingResult<ResultResponse>> ListAllAsync(PagingRequest request, CancellationToken cancellationToken);

        Task<PagingResult<ResultResponse>> ListMineAsync(PagingRequest request, CancellationToken cancellationToken);

        Task<ResultResponse> GetByIdAsync(int id, CancellationToken cancellationToken);
    }
}
