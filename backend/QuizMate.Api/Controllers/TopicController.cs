using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Curriculum.Commands.Topics;
using QuizMate.Application.Curriculum.Queries.Topics;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Constants;

namespace QuizMate.Api.Controllers
{
    [Route("api/topics")]
    [ApiController]
    public sealed class TopicController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public TopicController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpGet("{id:int}")]
        [AllowAnonymous]
        public Task<TopicResponse> GetTopicById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetTopicByIdQuery(id), cancellationToken);

        [HttpPost]
        [Authorize(Roles = RoleNames.Admin)]
        public async Task<ActionResult<int>> CreateOfficialTopic([FromBody] CreateTopicRequest request, CancellationToken cancellationToken)
        {
            var id = await _commandDispatcher.SendAsync(new CreateOfficialTopicCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetTopicById), new { id }, id);
        }

        [HttpPut("{id:int}")]
        [Authorize(Roles = RoleNames.Admin)]
        public Task<int> UpdateOfficialTopic([FromRoute] int id
            , [FromBody] UpdateTopicRequest request
            , CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateOfficialTopicCommand(id, request), cancellationToken);

        [HttpDelete("{id:int}")]
        [Authorize(Roles = RoleNames.Admin)]
        public async Task<IActionResult> DeleteOfficialTopic([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DeleteOfficialTopicCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpPost("{id:int}/toggle-active")]
        [Authorize(Roles = RoleNames.Admin)]
        public Task<ToggleActiveCurriculumItemResponse> ToggleActive([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ToggleActiveTopicCommand(id), cancellationToken);

        [HttpPost("custom")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public async Task<ActionResult<int>> CreateCustomTopic([FromBody] CreateTopicRequest request, CancellationToken cancellationToken)
        {
            var id = await _commandDispatcher.SendAsync(new CreateCustomTopicCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetTopicById), new { id }, id);
        }

        [HttpPut("custom/{id:int}")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<int> UpdateCustomTopic([FromRoute] int id
            , [FromBody] UpdateTopicRequest request
            , CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateCustomTopicCommand(id, request), cancellationToken);

        [HttpDelete("custom/{id:int}")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public async Task<IActionResult> DeleteCustomTopic([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DeleteCustomTopicCommand(id), cancellationToken);
            return NoContent();
        }
    }
}
