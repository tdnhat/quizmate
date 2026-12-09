using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;

namespace QuizMate.Application.Results.Commands.Results
{
    internal interface IResultCommandService : IFeatureService
    {
        Task<ResultResponse> SubmitAsync(SubmitResultRequest request, CancellationToken cancellationToken);
    }
}
