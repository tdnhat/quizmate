using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Assignments.Requests;

namespace QuizMate.Application.Assignments.Commands.Assignments
{
    internal interface IAssignmentCommandService : IFeatureService
    {
        Task<int> CreateAsync(int classroomId, CreateAssignmentRequest request, CancellationToken cancellationToken);

        Task<int> UpdateAsync(int id, UpdateAssignmentRequest request, CancellationToken cancellationToken);

        Task<int> CloseAsync(int id, CancellationToken cancellationToken);

        Task<int> ReopenAsync(int id, CancellationToken cancellationToken);

        Task DeleteAsync(int id, CancellationToken cancellationToken);
    }
}
