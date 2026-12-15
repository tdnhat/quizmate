using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Classrooms.Requests;

namespace QuizMate.Application.Classrooms.Commands.Classrooms
{
    internal interface IClassroomCommandService : IFeatureService
    {
        Task<int> CreateAsync(CreateClassroomRequest request, CancellationToken cancellationToken);

        Task<int> UpdateAsync(int id, UpdateClassroomRequest request, CancellationToken cancellationToken);

        Task<string> RegenerateJoinCodeAsync(int id, CancellationToken cancellationToken);

        Task<int> ArchiveAsync(int id, CancellationToken cancellationToken);

        Task<int> ReactivateAsync(int id, CancellationToken cancellationToken);

        Task DeleteAsync(int id, CancellationToken cancellationToken);
    }
}
