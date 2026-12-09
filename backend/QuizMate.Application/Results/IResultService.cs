using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Result;

namespace QuizMate.Application.Results
{
    internal interface IResultService : IFeatureService
    {
        Task<List<ResultDto>> ListAllAsync(CancellationToken cancellationToken);

        Task<List<ResultDto>> ListMineAsync(CancellationToken cancellationToken);

        Task<ResultDto> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<ResultDto> SubmitAsync(CreateResultRequestDto request, CancellationToken cancellationToken);
    }
}
