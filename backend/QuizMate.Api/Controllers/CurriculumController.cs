using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Curriculum.Commands.Curriculums;
using QuizMate.Application.Curriculum.Queries.Curriculums;
using QuizMate.Application.Curriculum.Queries.Grades;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Enums;

namespace QuizMate.Api.Controllers
{
    [Route("api/curriculums")]
    [ApiController]
    public sealed class CurriculumController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public CurriculumController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpGet]
        [AllowAnonymous]
        public Task<List<CurriculumResponse>> GetAllCurriculums([FromQuery] bool includeInactive, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetCurriculumsQuery(includeInactive), cancellationToken);

        [HttpGet("{id:int}")]
        [AllowAnonymous]
        public Task<CurriculumResponse> GetCurriculumById([FromRoute] int id
            , [FromQuery] bool includeInactive
            , CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetCurriculumByIdQuery(id, includeInactive), cancellationToken);

        [HttpGet("{curriculumId:int}/grades")]
        [AllowAnonymous]
        public Task<List<GradeResponse>> GetGradesByCurriculum([FromRoute] int curriculumId
            , [FromQuery] EducationStage? educationStage
            , [FromQuery] bool includeInactive
            , CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetGradesByCurriculumQuery(curriculumId, educationStage, includeInactive), cancellationToken);

        [HttpPost]
        [Authorize(Roles = RoleNames.Admin)]
        public async Task<ActionResult<int>> CreateCurriculum([FromBody] CreateCurriculumRequest request, CancellationToken cancellationToken)
        {
            var id = await _commandDispatcher.SendAsync(new CreateCurriculumCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetCurriculumById), new { id }, id);
        }

        [HttpPut("{id:int}")]
        [Authorize(Roles = RoleNames.Admin)]
        public Task<int> UpdateCurriculum([FromRoute] int id
            , [FromBody] UpdateCurriculumRequest request
            , CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateCurriculumCommand(id, request), cancellationToken);

        [HttpPost("{id:int}/toggle-active")]
        [Authorize(Roles = RoleNames.Admin)]
        public Task<ToggleActiveCurriculumItemResponse> ToggleActive([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ToggleActiveCurriculumCommand(id), cancellationToken);

        [HttpDelete("{id:int}")]
        [Authorize(Roles = RoleNames.Admin)]
        public async Task<IActionResult> DeleteCurriculum([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DeleteCurriculumCommand(id), cancellationToken);
            return NoContent();
        }
    }
}
