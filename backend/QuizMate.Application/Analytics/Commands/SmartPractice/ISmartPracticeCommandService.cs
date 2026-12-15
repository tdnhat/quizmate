using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;

namespace QuizMate.Application.Analytics.Commands.SmartPractice
{
    internal interface ISmartPracticeCommandService : IFeatureService
    {
        Task<SmartPracticeResponse> CreateAsync(CreateSmartPracticeRequest request, CancellationToken cancellationToken);
    }
}
