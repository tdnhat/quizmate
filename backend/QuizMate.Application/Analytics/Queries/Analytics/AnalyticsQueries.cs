using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;
using QuizMate.Contracts.Common;

namespace QuizMate.Application.Analytics.Queries.Analytics
{
    public record GetMySkillMapQuery(int? SubjectId) : IQuery<StudentSkillMapResponse>;

    internal sealed class GetMySkillMapQueryHandler
        : IQueryHandler<GetMySkillMapQuery, StudentSkillMapResponse>
    {
        private readonly IAnalyticsQueryService _service;

        public GetMySkillMapQueryHandler(IAnalyticsQueryService service)
        {
            _service = service;
        }

        public Task<StudentSkillMapResponse> HandleAsync(GetMySkillMapQuery query, CancellationToken cancellationToken) =>
            _service.GetMySkillMapAsync(query.SubjectId, cancellationToken);
    }

    public record GetMyMistakesQuery(ListMistakesRequest Request) : IQuery<PagingResult<MistakeEntryResponse>>;

    internal sealed class GetMyMistakesQueryHandler
        : IQueryHandler<GetMyMistakesQuery, PagingResult<MistakeEntryResponse>>
    {
        private readonly IAnalyticsQueryService _service;

        public GetMyMistakesQueryHandler(IAnalyticsQueryService service)
        {
            _service = service;
        }

        public Task<PagingResult<MistakeEntryResponse>> HandleAsync(GetMyMistakesQuery query, CancellationToken cancellationToken) =>
            _service.ListMyMistakesAsync(query.Request, cancellationToken);
    }

    public record GetClassroomHeatmapQuery(int ClassroomId, int? SubjectId) : IQuery<ClassKnowledgeHeatmapResponse>;

    internal sealed class GetClassroomHeatmapQueryHandler
        : IQueryHandler<GetClassroomHeatmapQuery, ClassKnowledgeHeatmapResponse>
    {
        private readonly IAnalyticsQueryService _service;

        public GetClassroomHeatmapQueryHandler(IAnalyticsQueryService service)
        {
            _service = service;
        }

        public Task<ClassKnowledgeHeatmapResponse> HandleAsync(GetClassroomHeatmapQuery query, CancellationToken cancellationToken) =>
            _service.GetClassroomHeatmapAsync(query.ClassroomId, query.SubjectId, cancellationToken);
    }

    public record GetChildDashboardQuery(int StudentId) : IQuery<ParentChildDashboardResponse>;

    internal sealed class GetChildDashboardQueryHandler
        : IQueryHandler<GetChildDashboardQuery, ParentChildDashboardResponse>
    {
        private readonly IAnalyticsQueryService _service;

        public GetChildDashboardQueryHandler(IAnalyticsQueryService service)
        {
            _service = service;
        }

        public Task<ParentChildDashboardResponse> HandleAsync(GetChildDashboardQuery query, CancellationToken cancellationToken) =>
            _service.GetChildDashboardAsync(query.StudentId, cancellationToken);
    }

    public record GetMyWeeklyDigestsQuery(ListWeeklyDigestsRequest Request) : IQuery<PagingResult<ParentWeeklyDigestResponse>>;

    internal sealed class GetMyWeeklyDigestsQueryHandler
        : IQueryHandler<GetMyWeeklyDigestsQuery, PagingResult<ParentWeeklyDigestResponse>>
    {
        private readonly IAnalyticsQueryService _service;

        public GetMyWeeklyDigestsQueryHandler(IAnalyticsQueryService service)
        {
            _service = service;
        }

        public Task<PagingResult<ParentWeeklyDigestResponse>> HandleAsync(GetMyWeeklyDigestsQuery query, CancellationToken cancellationToken) =>
            _service.ListMyWeeklyDigestsAsync(query.Request, cancellationToken);
    }
}
