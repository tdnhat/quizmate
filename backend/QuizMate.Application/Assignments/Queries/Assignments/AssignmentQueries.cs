using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Assignments.Requests;
using QuizMate.Contracts.Assignments.Responses;
using QuizMate.Contracts.Common;

namespace QuizMate.Application.Assignments.Queries.Assignments
{
    public record GetClassroomAssignmentsQuery(int ClassroomId, ListAssignmentsRequest Request) : IQuery<PagingResult<AssignmentResponse>>;

    internal sealed class GetClassroomAssignmentsQueryHandler
        : IQueryHandler<GetClassroomAssignmentsQuery, PagingResult<AssignmentResponse>>
    {
        private readonly IAssignmentQueryService _service;

        public GetClassroomAssignmentsQueryHandler(IAssignmentQueryService service)
        {
            _service = service;
        }

        public Task<PagingResult<AssignmentResponse>> HandleAsync(GetClassroomAssignmentsQuery query, CancellationToken cancellationToken) =>
            _service.ListByClassroomAsync(query.ClassroomId, query.Request, cancellationToken);
    }

    public record GetMyAssignmentsQuery(ListAssignmentsRequest Request) : IQuery<PagingResult<AssignmentResponse>>;

    internal sealed class GetMyAssignmentsQueryHandler
        : IQueryHandler<GetMyAssignmentsQuery, PagingResult<AssignmentResponse>>
    {
        private readonly IAssignmentQueryService _service;

        public GetMyAssignmentsQueryHandler(IAssignmentQueryService service)
        {
            _service = service;
        }

        public Task<PagingResult<AssignmentResponse>> HandleAsync(GetMyAssignmentsQuery query, CancellationToken cancellationToken) =>
            _service.ListMineAsync(query.Request, cancellationToken);
    }

    public record GetAssignmentByIdQuery(int Id) : IQuery<AssignmentResponse>;

    internal sealed class GetAssignmentByIdQueryHandler
        : IQueryHandler<GetAssignmentByIdQuery, AssignmentResponse>
    {
        private readonly IAssignmentQueryService _service;

        public GetAssignmentByIdQueryHandler(IAssignmentQueryService service)
        {
            _service = service;
        }

        public Task<AssignmentResponse> HandleAsync(GetAssignmentByIdQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.Id, cancellationToken);
    }

    public record GetAssignmentSubmissionsQuery(int AssignmentId) : IQuery<List<AssignmentSubmissionSummaryResponse>>;

    internal sealed class GetAssignmentSubmissionsQueryHandler
        : IQueryHandler<GetAssignmentSubmissionsQuery, List<AssignmentSubmissionSummaryResponse>>
    {
        private readonly IAssignmentQueryService _service;

        public GetAssignmentSubmissionsQueryHandler(IAssignmentQueryService service)
        {
            _service = service;
        }

        public Task<List<AssignmentSubmissionSummaryResponse>> HandleAsync(GetAssignmentSubmissionsQuery query, CancellationToken cancellationToken) =>
            _service.GetSubmissionsAsync(query.AssignmentId, cancellationToken);
    }

    public record GetClassroomGradebookQuery(int ClassroomId) : IQuery<ClassroomGradebookResponse>;

    internal sealed class GetClassroomGradebookQueryHandler
        : IQueryHandler<GetClassroomGradebookQuery, ClassroomGradebookResponse>
    {
        private readonly IAssignmentQueryService _service;

        public GetClassroomGradebookQueryHandler(IAssignmentQueryService service)
        {
            _service = service;
        }

        public Task<ClassroomGradebookResponse> HandleAsync(GetClassroomGradebookQuery query, CancellationToken cancellationToken) =>
            _service.GetClassroomGradebookAsync(query.ClassroomId, cancellationToken);
    }
}
