using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Results.Responses;

namespace QuizMate.Application.Results.Queries.Results
{
    internal interface IResultQueryService : IFeatureService
    {
        Task<List<ResultResponse>> ListAllAsync(CancellationToken cancellationToken);

        Task<List<ResultResponse>> ListMineAsync(CancellationToken cancellationToken);

        Task<ResultResponse> GetByIdAsync(int id, CancellationToken cancellationToken);
    }
}
