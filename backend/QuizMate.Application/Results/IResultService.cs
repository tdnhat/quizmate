using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Result;

namespace QuizMate.Application.Results
{
    internal interface IResultService : IFeatureService
    {
        Task<List<ResultResponse>> ListAllAsync(CancellationToken cancellationToken);

        Task<List<ResultResponse>> ListMineAsync(CancellationToken cancellationToken);

        Task<ResultResponse> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<ResultResponse> SubmitAsync(CreateResultRequestDto request, CancellationToken cancellationToken);
    }
}
