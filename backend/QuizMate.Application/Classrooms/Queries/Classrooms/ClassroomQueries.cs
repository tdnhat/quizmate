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
        private readonly IClassroomQueryService _service;

        public GetTeachingClassroomsQueryHandler(IClassroomQueryService service)
        {
            _service = service;
        }

        public Task<PagingResult<ClassroomResponse>> HandleAsync(GetTeachingClassroomsQuery query, CancellationToken cancellationToken) =>
            _service.ListTeachingAsync(query.Request, cancellationToken);
    }

    public record GetEnrolledClassroomsQuery(ListClassroomsRequest Request) : IQuery<PagingResult<ClassroomResponse>>;

    internal sealed class GetEnrolledClassroomsQueryHandler
        : IQueryHandler<GetEnrolledClassroomsQuery, PagingResult<ClassroomResponse>>
    {
        private readonly IClassroomQueryService _service;

        public GetEnrolledClassroomsQueryHandler(IClassroomQueryService service)
        {
            _service = service;
        }

        public Task<PagingResult<ClassroomResponse>> HandleAsync(GetEnrolledClassroomsQuery query, CancellationToken cancellationToken) =>
            _service.ListEnrolledAsync(query.Request, cancellationToken);
    }

    public record GetClassroomByIdQuery(int Id) : IQuery<ClassroomResponse>;

    internal sealed class GetClassroomByIdQueryHandler
        : IQueryHandler<GetClassroomByIdQuery, ClassroomResponse>
    {
        private readonly IClassroomQueryService _service;

        public GetClassroomByIdQueryHandler(IClassroomQueryService service)
        {
            _service = service;
        }

        public Task<ClassroomResponse> HandleAsync(GetClassroomByIdQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.Id, cancellationToken);
    }

    public record GetClassroomMembersQuery(int ClassroomId) : IQuery<List<ClassroomMemberResponse>>;

    internal sealed class GetClassroomMembersQueryHandler
        : IQueryHandler<GetClassroomMembersQuery, List<ClassroomMemberResponse>>
    {
        private readonly IClassroomQueryService _service;

        public GetClassroomMembersQueryHandler(IClassroomQueryService service)
        {
            _service = service;
        }

        public Task<List<ClassroomMemberResponse>> HandleAsync(GetClassroomMembersQuery query, CancellationToken cancellationToken) =>
            _service.ListMembersAsync(query.ClassroomId, cancellationToken);
    }

    public record GetClassroomGroupsQuery(int ClassroomId) : IQuery<List<ClassroomGroupResponse>>;

    internal sealed class GetClassroomGroupsQueryHandler
        : IQueryHandler<GetClassroomGroupsQuery, List<ClassroomGroupResponse>>
    {
        private readonly IClassroomQueryService _service;

        public GetClassroomGroupsQueryHandler(IClassroomQueryService service)
        {
            _service = service;
        }

        public Task<List<ClassroomGroupResponse>> HandleAsync(GetClassroomGroupsQuery query, CancellationToken cancellationToken) =>
            _service.ListGroupsAsync(query.ClassroomId, cancellationToken);
    }
}
