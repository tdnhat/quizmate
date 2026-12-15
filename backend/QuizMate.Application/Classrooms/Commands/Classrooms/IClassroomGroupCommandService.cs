using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Classrooms.Requests;

namespace QuizMate.Application.Classrooms.Commands.Classrooms
{
    internal interface IClassroomGroupCommandService : IFeatureService
    {
        Task<int> CreateGroupAsync(int classroomId, CreateClassroomGroupRequest request, CancellationToken cancellationToken);

        Task<int> UpdateGroupAsync(int classroomId, int groupId, UpdateClassroomGroupRequest request, CancellationToken cancellationToken);

        Task SetGroupMembersAsync(int classroomId, int groupId, SetClassroomGroupMembersRequest request, CancellationToken cancellationToken);

        Task DeleteGroupAsync(int classroomId, int groupId, CancellationToken cancellationToken);
    }
}
