using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;

namespace QuizMate.Application.Analytics.Commands.Analytics
{
    internal interface IAnalyticsCommandService : IFeatureService
    {
        Task<SmartPracticeResponse> CreateSmartPracticeAsync(CreateSmartPracticeRequest request, CancellationToken cancellationToken);

        Task<RemedialAssignmentResponse> CreateRemedialAssignmentAsync(int classroomId, CreateRemedialAssignmentRequest request, CancellationToken cancellationToken);

        Task MarkWeeklyDigestAsReadAsync(int digestId, CancellationToken cancellationToken);
    }
}
