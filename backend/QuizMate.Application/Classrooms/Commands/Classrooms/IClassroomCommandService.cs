using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Classrooms.Requests;
using QuizMate.Contracts.Classrooms.Responses;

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

        Task<JoinClassroomResponse> JoinByCodeAsync(JoinClassroomRequest request, CancellationToken cancellationToken);

        Task ApproveMemberAsync(int classroomId, int studentId, CancellationToken cancellationToken);

        Task RemoveMemberAsync(int classroomId, int studentId, CancellationToken cancellationToken);

        Task<int> CreateGroupAsync(int classroomId, CreateClassroomGroupRequest request, CancellationToken cancellationToken);

        Task<int> UpdateGroupAsync(int classroomId, int groupId, UpdateClassroomGroupRequest request, CancellationToken cancellationToken);

        Task SetGroupMembersAsync(int classroomId, int groupId, SetClassroomGroupMembersRequest request, CancellationToken cancellationToken);

        Task DeleteGroupAsync(int classroomId, int groupId, CancellationToken cancellationToken);
    }
}
