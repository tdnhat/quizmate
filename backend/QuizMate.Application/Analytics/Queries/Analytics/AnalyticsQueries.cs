using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;
using QuizMate.Contracts.Common;

namespace QuizMate.Application.Analytics.Queries.Analytics
{
    public record GetMyProgressQuery : IQuery<LearningProgressResponse>;

    internal sealed class GetMyProgressQueryHandler(IAnalyticsQueryService service)
        : IQueryHandler<GetMyProgressQuery, LearningProgressResponse>
    {
        public Task<LearningProgressResponse> HandleAsync(GetMyProgressQuery query, CancellationToken cancellationToken) =>
            service.GetMyProgressAsync(cancellationToken);
    }

    public record GetMySkillMapQuery(int? SubjectId) : IQuery<StudentSkillMapResponse>;

    internal sealed class GetMySkillMapQueryHandler
        : IQueryHandler<GetMySkillMapQuery, StudentSkillMapResponse>
    {
        private readonly IAnalyticsQueryService _analyticsQueryService;

        public GetMySkillMapQueryHandler(IAnalyticsQueryService analyticsQueryService)
        {
            _analyticsQueryService = analyticsQueryService;
        }

        public Task<StudentSkillMapResponse> HandleAsync(GetMySkillMapQuery query, CancellationToken cancellationToken) =>
            _analyticsQueryService.GetMySkillMapAsync(query.SubjectId, cancellationToken);
    }

    public record GetMyMistakesQuery(ListMistakesRequest Request) : IQuery<PagingResult<MistakeEntryResponse>>;

    internal sealed class GetMyMistakesQueryHandler
        : IQueryHandler<GetMyMistakesQuery, PagingResult<MistakeEntryResponse>>
    {
        private readonly IAnalyticsQueryService _analyticsQueryService;

        public GetMyMistakesQueryHandler(IAnalyticsQueryService analyticsQueryService)
        {
            _analyticsQueryService = analyticsQueryService;
        }

        public Task<PagingResult<MistakeEntryResponse>> HandleAsync(GetMyMistakesQuery query, CancellationToken cancellationToken) =>
            _analyticsQueryService.ListMyMistakesAsync(query.Request, cancellationToken);
    }

    public record GetClassroomHeatmapQuery(int ClassroomId, int? SubjectId) : IQuery<ClassKnowledgeHeatmapResponse>;

    internal sealed class GetClassroomHeatmapQueryHandler
        : IQueryHandler<GetClassroomHeatmapQuery, ClassKnowledgeHeatmapResponse>
    {
        private readonly IAnalyticsQueryService _analyticsQueryService;

        public GetClassroomHeatmapQueryHandler(IAnalyticsQueryService analyticsQueryService)
        {
            _analyticsQueryService = analyticsQueryService;
        }

        public Task<ClassKnowledgeHeatmapResponse> HandleAsync(GetClassroomHeatmapQuery query, CancellationToken cancellationToken) =>
            _analyticsQueryService.GetClassroomHeatmapAsync(query.ClassroomId, query.SubjectId, cancellationToken);
    }

    public record GetChildDashboardQuery(int StudentId) : IQuery<ParentChildDashboardResponse>;

    internal sealed class GetChildDashboardQueryHandler
        : IQueryHandler<GetChildDashboardQuery, ParentChildDashboardResponse>
    {
        private readonly IAnalyticsQueryService _analyticsQueryService;

        public GetChildDashboardQueryHandler(IAnalyticsQueryService analyticsQueryService)
        {
            _analyticsQueryService = analyticsQueryService;
        }

        public Task<ParentChildDashboardResponse> HandleAsync(GetChildDashboardQuery query, CancellationToken cancellationToken) =>
            _analyticsQueryService.GetChildDashboardAsync(query.StudentId, cancellationToken);
    }

    public record GetMyWeeklyDigestsQuery(ListWeeklyDigestsRequest Request) : IQuery<PagingResult<ParentWeeklyDigestResponse>>;

    internal sealed class GetMyWeeklyDigestsQueryHandler
        : IQueryHandler<GetMyWeeklyDigestsQuery, PagingResult<ParentWeeklyDigestResponse>>
    {
        private readonly IAnalyticsQueryService _analyticsQueryService;

        public GetMyWeeklyDigestsQueryHandler(IAnalyticsQueryService analyticsQueryService)
        {
            _analyticsQueryService = analyticsQueryService;
        }

        public Task<PagingResult<ParentWeeklyDigestResponse>> HandleAsync(GetMyWeeklyDigestsQuery query, CancellationToken cancellationToken) =>
            _analyticsQueryService.ListMyWeeklyDigestsAsync(query.Request, cancellationToken);
    }

    public record GetTeacherDashboardQuery : IQuery<TeacherDashboardResponse>;

    internal sealed class GetTeacherDashboardQueryHandler(IAnalyticsQueryService analyticsQueryService)
        : IQueryHandler<GetTeacherDashboardQuery, TeacherDashboardResponse>
    {
        public Task<TeacherDashboardResponse> HandleAsync(GetTeacherDashboardQuery query, CancellationToken cancellationToken) =>
            analyticsQueryService.GetTeacherDashboardAsync(cancellationToken);
    }

    public record GetAdminDashboardQuery : IQuery<AdminDashboardResponse>;

    internal sealed class GetAdminDashboardQueryHandler(IAnalyticsQueryService analyticsQueryService)
        : IQueryHandler<GetAdminDashboardQuery, AdminDashboardResponse>
    {
        public Task<AdminDashboardResponse> HandleAsync(GetAdminDashboardQuery query, CancellationToken cancellationToken) =>
            analyticsQueryService.GetAdminDashboardAsync(cancellationToken);
    }
}
