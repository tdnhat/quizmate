using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Classrooms.Requests;
using QuizMate.Contracts.Classrooms.Responses;

namespace QuizMate.Application.Classrooms.Commands.Classrooms
{
    internal interface IClassroomMemberCommandService : IFeatureService
    {
        Task<JoinClassroomResponse> JoinByCodeAsync(JoinClassroomRequest request, CancellationToken cancellationToken);

        Task ApproveMemberAsync(int classroomId, int studentId, CancellationToken cancellationToken);

        Task RemoveMemberAsync(int classroomId, int studentId, CancellationToken cancellationToken);
    }
}
