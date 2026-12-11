using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Classrooms.Requests;
using QuizMate.Contracts.Classrooms.Responses;
using QuizMate.Contracts.Common;

namespace QuizMate.Application.Classrooms.Queries.Classrooms
{
    public record GetTeachingClassroomsQuery(ListClassroomsRequest Request) : IQuery<PagingResult<ClassroomResponse>>;

    internal sealed class GetTeachingClassroomsQueryHandler
        : IQueryHandler<GetTeachingClassroomsQuery, PagingResult<ClassroomResponse>>
    {
        private readonly IClassroomQueryService _classroomQueryService;

        public GetTeachingClassroomsQueryHandler(IClassroomQueryService classroomQueryService)
        {
            _classroomQueryService = classroomQueryService;
        }

        public Task<PagingResult<ClassroomResponse>> HandleAsync(GetTeachingClassroomsQuery query, CancellationToken cancellationToken) =>
            _classroomQueryService.ListTeachingAsync(query.Request, cancellationToken);
    }

    public record GetEnrolledClassroomsQuery(ListClassroomsRequest Request) : IQuery<PagingResult<ClassroomResponse>>;

    internal sealed class GetEnrolledClassroomsQueryHandler
        : IQueryHandler<GetEnrolledClassroomsQuery, PagingResult<ClassroomResponse>>
    {
        private readonly IClassroomQueryService _classroomQueryService;

        public GetEnrolledClassroomsQueryHandler(IClassroomQueryService classroomQueryService)
        {
            _classroomQueryService = classroomQueryService;
        }

        public Task<PagingResult<ClassroomResponse>> HandleAsync(GetEnrolledClassroomsQuery query, CancellationToken cancellationToken) =>
            _classroomQueryService.ListEnrolledAsync(query.Request, cancellationToken);
    }

    public record GetClassroomByIdQuery(int Id) : IQuery<ClassroomResponse>;

    internal sealed class GetClassroomByIdQueryHandler
        : IQueryHandler<GetClassroomByIdQuery, ClassroomResponse>
    {
        private readonly IClassroomQueryService _classroomQueryService;

        public GetClassroomByIdQueryHandler(IClassroomQueryService classroomQueryService)
        {
            _classroomQueryService = classroomQueryService;
        }

        public Task<ClassroomResponse> HandleAsync(GetClassroomByIdQuery query, CancellationToken cancellationToken) =>
            _classroomQueryService.GetByIdAsync(query.Id, cancellationToken);
    }

    public record GetClassroomMembersQuery(int ClassroomId) : IQuery<List<ClassroomMemberResponse>>;

    internal sealed class GetClassroomMembersQueryHandler
        : IQueryHandler<GetClassroomMembersQuery, List<ClassroomMemberResponse>>
    {
        private readonly IClassroomQueryService _classroomQueryService;

        public GetClassroomMembersQueryHandler(IClassroomQueryService classroomQueryService)
        {
            _classroomQueryService = classroomQueryService;
        }

        public Task<List<ClassroomMemberResponse>> HandleAsync(GetClassroomMembersQuery query, CancellationToken cancellationToken) =>
            _classroomQueryService.ListMembersAsync(query.ClassroomId, cancellationToken);
    }

    public record GetClassroomGroupsQuery(int ClassroomId) : IQuery<List<ClassroomGroupResponse>>;

    internal sealed class GetClassroomGroupsQueryHandler
        : IQueryHandler<GetClassroomGroupsQuery, List<ClassroomGroupResponse>>
    {
        private readonly IClassroomQueryService _classroomQueryService;

        public GetClassroomGroupsQueryHandler(IClassroomQueryService classroomQueryService)
        {
            _classroomQueryService = classroomQueryService;
        }

        public Task<List<ClassroomGroupResponse>> HandleAsync(GetClassroomGroupsQuery query, CancellationToken cancellationToken) =>
            _classroomQueryService.ListGroupsAsync(query.ClassroomId, cancellationToken);
    }
}
