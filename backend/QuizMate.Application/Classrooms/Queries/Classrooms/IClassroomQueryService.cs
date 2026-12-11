using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Classrooms.Requests;
using QuizMate.Contracts.Classrooms.Responses;
using QuizMate.Contracts.Common;

namespace QuizMate.Application.Classrooms.Queries.Classrooms
{
    internal interface IClassroomQueryService : IFeatureService
    {
        Task<PagingResult<ClassroomResponse>> ListTeachingAsync(ListClassroomsRequest request, CancellationToken cancellationToken);

        Task<PagingResult<ClassroomResponse>> ListEnrolledAsync(ListClassroomsRequest request, CancellationToken cancellationToken);

        Task<ClassroomResponse> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<List<ClassroomMemberResponse>> ListMembersAsync(int classroomId, CancellationToken cancellationToken);

        Task<List<ClassroomGroupResponse>> ListGroupsAsync(int classroomId, CancellationToken cancellationToken);
    }
}
