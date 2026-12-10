using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Results.Requests;

namespace QuizMate.Application.Results.Commands.Results
{
    internal interface IResultCommandService : IFeatureService
    {
        Task<int> SubmitAsync(SubmitResultRequest request, CancellationToken cancellationToken);
    }
}
