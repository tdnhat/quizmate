using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Analytics.Commands.Analytics;
using QuizMate.Application.Analytics.Commands.SmartPractice;
using QuizMate.Application.Analytics.Queries.Analytics;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Constants;

namespace QuizMate.Api.Controllers
{
    [Route("api/analytics")]
    [ApiController]
    [Authorize]
    public sealed class AnalyticsController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public AnalyticsController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpGet("progress/mine")]
        [Authorize(Roles = RoleNames.Student)]
        public Task<LearningProgressResponse> GetMyProgress(CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetMyProgressQuery(), cancellationToken);

        [HttpGet("skill-map/mine")]
        public Task<StudentSkillMapResponse> GetMySkillMap([FromQuery] int? subjectId, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetMySkillMapQuery(subjectId), cancellationToken);

        [HttpGet("mistakes/mine")]
        public Task<PagingResult<MistakeEntryResponse>> GetMyMistakes([FromQuery] ListMistakesRequest request, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetMyMistakesQuery(request), cancellationToken);

        [HttpPost("mistakes/check")]
        public Task<bool> CheckMistake([FromBody] CheckMistakeRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new CheckMistakeCommand(request), cancellationToken);

        [HttpPost("smart-practice")]
        public Task<SmartPracticeResponse> CreateSmartPractice([FromBody] CreateSmartPracticeRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new CreateSmartPracticeCommand(request), cancellationToken);

        [HttpGet("children/{studentId:int}/dashboard")]
        [Authorize(Roles = $"{RoleNames.Parent},{RoleNames.Admin}")]
        public Task<ParentChildDashboardResponse> GetChildDashboard([FromRoute] int studentId, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetChildDashboardQuery(studentId), cancellationToken);

        [HttpGet("weekly-digests/mine")]
        [Authorize(Roles = $"{RoleNames.Parent},{RoleNames.Admin}")]
        public Task<PagingResult<ParentWeeklyDigestResponse>> GetMyWeeklyDigests([FromQuery] ListWeeklyDigestsRequest request, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetMyWeeklyDigestsQuery(request), cancellationToken);

        [HttpPost("weekly-digests/{id:int}/read")]
        [Authorize(Roles = $"{RoleNames.Parent},{RoleNames.Admin}")]
        public async Task<IActionResult> MarkWeeklyDigestAsRead([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new MarkWeeklyDigestAsReadCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpGet("teacher/dashboard")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<TeacherDashboardResponse> GetTeacherDashboard(CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetTeacherDashboardQuery(), cancellationToken);

        [HttpGet("admin/dashboard")]
        [Authorize(Roles = RoleNames.Admin)]
        public Task<AdminDashboardResponse> GetAdminDashboard(CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetAdminDashboardQuery(), cancellationToken);
    }
}
