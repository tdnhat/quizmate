using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Assignments.Requests;
using QuizMate.Contracts.Assignments.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Assignments.Queries.Assignments
{
    internal interface IAssignmentQueryService : IFeatureService
    {
        Task<PagingResult<ManagedSubmissionResponse>> ListManagedSubmissionsAsync(
            ListManagedSubmissionsRequest request, CancellationToken cancellationToken);

        Task<PagingResult<AssignmentResponse>> ListByClassroomAsync(int classroomId, ListAssignmentsRequest request, CancellationToken cancellationToken);

        Task<PagingResult<AssignmentResponse>> ListMineAsync(ListMyAssignmentsRequest request, CancellationToken cancellationToken);

        Task<AssignmentResponse> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<TakeQuizResponse> GetTakeQuizAsync(int id, CancellationToken cancellationToken);

        Task<List<AssignmentSubmissionSummaryResponse>> GetSubmissionsAsync(int assignmentId, CancellationToken cancellationToken);

        Task<ClassroomGradebookResponse> GetClassroomGradebookAsync(int classroomId, CancellationToken cancellationToken);
    }
}
