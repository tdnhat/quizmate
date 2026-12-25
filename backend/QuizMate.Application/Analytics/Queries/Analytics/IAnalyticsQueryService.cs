using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;
using QuizMate.Contracts.Common;

namespace QuizMate.Application.Analytics.Queries.Analytics
{
    internal interface IAnalyticsQueryService : IFeatureService
    {
        Task<LearningProgressResponse> GetMyProgressAsync(CancellationToken cancellationToken);

        Task<StudentSkillMapResponse> GetMySkillMapAsync(int? subjectId, CancellationToken cancellationToken);

        Task<PagingResult<MistakeEntryResponse>> ListMyMistakesAsync(ListMistakesRequest request, CancellationToken cancellationToken, int? entryId = null);

        Task<ClassKnowledgeHeatmapResponse> GetClassroomHeatmapAsync(int classroomId, int? subjectId, CancellationToken cancellationToken);

        Task<ParentChildDashboardResponse> GetChildDashboardAsync(int studentId, CancellationToken cancellationToken);

        Task<PagingResult<ParentWeeklyDigestResponse>> ListMyWeeklyDigestsAsync(ListWeeklyDigestsRequest request, CancellationToken cancellationToken);

        Task<TeacherDashboardResponse> GetTeacherDashboardAsync(CancellationToken cancellationToken);

        Task<AdminDashboardResponse> GetAdminDashboardAsync(CancellationToken cancellationToken);
    }
}
