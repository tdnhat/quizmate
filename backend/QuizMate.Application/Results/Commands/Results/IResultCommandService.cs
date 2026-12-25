using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;

namespace QuizMate.Application.Results.Commands.Results
{
    internal interface IResultCommandService : IFeatureService
    {
        Task<int> SubmitAsync(SubmitResultRequest request, CancellationToken cancellationToken);

        Task<ResultSubmissionStatusResponse> AbortSubmissionAsync(Guid clientSubmissionId, CancellationToken cancellationToken);

        Task<UpdateResultFeedbackResponse> UpdateFeedbackAsync(int resultId, UpdateResultFeedbackRequest request, CancellationToken cancellationToken);
    }
}
