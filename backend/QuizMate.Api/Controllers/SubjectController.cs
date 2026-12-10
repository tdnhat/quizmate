using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Curriculum.Commands.Subjects;
using QuizMate.Application.Curriculum.Queries.Subjects;
using QuizMate.Application.Curriculum.Queries.Topics;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Constants;

namespace QuizMate.Api.Controllers
{
    [Route("api/subjects")]
    [ApiController]
    public sealed class SubjectController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public SubjectController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpGet]
        [AllowAnonymous]
        public Task<PagingResult<SubjectResponse>> GetSubjects([FromQuery] ListSubjectsRequest request, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetSubjectsQuery(request), cancellationToken);

        [HttpGet("{id:int}")]
        [AllowAnonymous]
        public Task<SubjectResponse> GetSubjectById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetSubjectByIdQuery(id), cancellationToken);

        [HttpGet("by-slug/{slug}")]
        [AllowAnonymous]
        public Task<SubjectResponse> GetSubjectBySlug([FromRoute] string slug, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetSubjectBySlugQuery(slug), cancellationToken);

        [HttpGet("{subjectId:int}/topics")]
        [AllowAnonymous]
        public Task<List<TopicResponse>> GetTopicsBySubject([FromRoute] int subjectId, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetTopicsBySubjectQuery(subjectId), cancellationToken);

        [HttpPost]
        [Authorize(Roles = RoleNames.Admin)]
        public async Task<ActionResult<int>> CreateSubject([FromBody] CreateSubjectRequest request, CancellationToken cancellationToken)
        {
            var id = await _commandDispatcher.SendAsync(new CreateSubjectCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetSubjectById), new { id }, id);
        }

        [HttpPut("{id:int}")]
        [Authorize(Roles = RoleNames.Admin)]
        public Task<int> UpdateSubject([FromRoute] int id
            , [FromBody] UpdateSubjectRequest request
            , CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateSubjectCommand(id, request), cancellationToken);

        [HttpPost("{id:int}/toggle-featured")]
        [Authorize(Roles = RoleNames.Admin)]
        public Task<int> ToggleFeatured([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ToggleFeaturedSubjectCommand(id), cancellationToken);

        [HttpPost("{id:int}/toggle-active")]
        [Authorize(Roles = RoleNames.Admin)]
        public Task<ToggleActiveCurriculumItemResponse> ToggleActive([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ToggleActiveSubjectCommand(id), cancellationToken);

        [HttpPatch("display-order")]
        [Authorize(Roles = RoleNames.Admin)]
        public async Task<IActionResult> ReorderSubjects([FromBody] ReorderSubjectsRequest request, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new ReorderSubjectsCommand(request), cancellationToken);
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = RoleNames.Admin)]
        public async Task<IActionResult> DeleteSubject([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DeleteSubjectCommand(id), cancellationToken);
            return NoContent();
        }
    }
}
