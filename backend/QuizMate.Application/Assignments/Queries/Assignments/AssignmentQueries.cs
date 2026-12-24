using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Assignments.Requests;
using QuizMate.Contracts.Assignments.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Assignments.Queries.Assignments
{
    public record GetManagedSubmissionsQuery(ListManagedSubmissionsRequest Request)
        : IQuery<PagingResult<ManagedSubmissionResponse>>;

    internal sealed class GetManagedSubmissionsQueryHandler(IAssignmentQueryService service)
        : IQueryHandler<GetManagedSubmissionsQuery, PagingResult<ManagedSubmissionResponse>>
    {
        public Task<PagingResult<ManagedSubmissionResponse>> HandleAsync(
            GetManagedSubmissionsQuery query, CancellationToken cancellationToken) =>
            service.ListManagedSubmissionsAsync(query.Request, cancellationToken);
    }

    public record GetClassroomAssignmentsQuery(int ClassroomId, ListAssignmentsRequest Request) : IQuery<PagingResult<AssignmentResponse>>;

    internal sealed class GetClassroomAssignmentsQueryHandler
        : IQueryHandler<GetClassroomAssignmentsQuery, PagingResult<AssignmentResponse>>
    {
        private readonly IAssignmentQueryService _assignmentQueryService;

        public GetClassroomAssignmentsQueryHandler(IAssignmentQueryService assignmentQueryService)
        {
            _assignmentQueryService = assignmentQueryService;
        }

        public Task<PagingResult<AssignmentResponse>> HandleAsync(GetClassroomAssignmentsQuery query, CancellationToken cancellationToken) =>
            _assignmentQueryService.ListByClassroomAsync(query.ClassroomId, query.Request, cancellationToken);
    }

    public record GetMyAssignmentsQuery(ListMyAssignmentsRequest Request) : IQuery<PagingResult<AssignmentResponse>>;

    internal sealed class GetMyAssignmentsQueryHandler
        : IQueryHandler<GetMyAssignmentsQuery, PagingResult<AssignmentResponse>>
    {
        private readonly IAssignmentQueryService _assignmentQueryService;

        public GetMyAssignmentsQueryHandler(IAssignmentQueryService assignmentQueryService)
        {
            _assignmentQueryService = assignmentQueryService;
        }

        public Task<PagingResult<AssignmentResponse>> HandleAsync(GetMyAssignmentsQuery query, CancellationToken cancellationToken) =>
            _assignmentQueryService.ListMineAsync(query.Request, cancellationToken);
    }

    public record GetAssignmentByIdQuery(int Id) : IQuery<AssignmentResponse>;

    internal sealed class GetAssignmentByIdQueryHandler
        : IQueryHandler<GetAssignmentByIdQuery, AssignmentResponse>
    {
        private readonly IAssignmentQueryService _assignmentQueryService;

        public GetAssignmentByIdQueryHandler(IAssignmentQueryService assignmentQueryService)
        {
            _assignmentQueryService = assignmentQueryService;
        }

        public Task<AssignmentResponse> HandleAsync(GetAssignmentByIdQuery query, CancellationToken cancellationToken) =>
            _assignmentQueryService.GetByIdAsync(query.Id, cancellationToken);
    }

    public record GetAssignmentTakeQuizQuery(int Id) : IQuery<TakeQuizResponse>;

    internal sealed class GetAssignmentTakeQuizQueryHandler
        : IQueryHandler<GetAssignmentTakeQuizQuery, TakeQuizResponse>
    {
        private readonly IAssignmentQueryService _assignmentQueryService;

        public GetAssignmentTakeQuizQueryHandler(IAssignmentQueryService assignmentQueryService)
        {
            _assignmentQueryService = assignmentQueryService;
        }

        public Task<TakeQuizResponse> HandleAsync(GetAssignmentTakeQuizQuery query, CancellationToken cancellationToken) =>
            _assignmentQueryService.GetTakeQuizAsync(query.Id, cancellationToken);
    }

    public record GetAssignmentSubmissionsQuery(int AssignmentId) : IQuery<List<AssignmentSubmissionSummaryResponse>>;

    internal sealed class GetAssignmentSubmissionsQueryHandler
        : IQueryHandler<GetAssignmentSubmissionsQuery, List<AssignmentSubmissionSummaryResponse>>
    {
        private readonly IAssignmentQueryService _assignmentQueryService;

        public GetAssignmentSubmissionsQueryHandler(IAssignmentQueryService assignmentQueryService)
        {
            _assignmentQueryService = assignmentQueryService;
        }

        public Task<List<AssignmentSubmissionSummaryResponse>> HandleAsync(GetAssignmentSubmissionsQuery query, CancellationToken cancellationToken) =>
            _assignmentQueryService.GetSubmissionsAsync(query.AssignmentId, cancellationToken);
    }

    public record GetClassroomGradebookQuery(int ClassroomId) : IQuery<ClassroomGradebookResponse>;

    internal sealed class GetClassroomGradebookQueryHandler
        : IQueryHandler<GetClassroomGradebookQuery, ClassroomGradebookResponse>
    {
        private readonly IAssignmentQueryService _assignmentQueryService;

        public GetClassroomGradebookQueryHandler(IAssignmentQueryService assignmentQueryService)
        {
            _assignmentQueryService = assignmentQueryService;
        }

        public Task<ClassroomGradebookResponse> HandleAsync(GetClassroomGradebookQuery query, CancellationToken cancellationToken) =>
            _assignmentQueryService.GetClassroomGradebookAsync(query.ClassroomId, cancellationToken);
    }
}
