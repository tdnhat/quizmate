using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;

namespace QuizMate.Application.Analytics.Commands.RemedialAssignments
{
    internal interface IRemedialAssignmentCommandService : IFeatureService
    {
        Task<RemedialAssignmentResponse> CreateAsync(int classroomId, CreateRemedialAssignmentRequest request, CancellationToken cancellationToken);
    }
}
