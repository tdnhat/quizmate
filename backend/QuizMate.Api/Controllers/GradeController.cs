using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Curriculum.Commands.Grades;
using QuizMate.Application.Curriculum.Queries.Grades;
using QuizMate.Application.Curriculum.Queries.Subjects;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Constants;

namespace QuizMate.Api.Controllers
{
    [Route("api/grades")]
    [ApiController]
    public sealed class GradeController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public GradeController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpGet("{id:int}")]
        [AllowAnonymous]
        public Task<GradeResponse> GetGradeById([FromRoute] int id
            , [FromQuery] bool includeInactive
            , CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetGradeByIdQuery(id, includeInactive), cancellationToken);

        [HttpGet("{gradeId:int}/subjects")]
        [AllowAnonymous]
        public Task<List<SubjectResponse>> GetSubjectsByGrade([FromRoute] int gradeId, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetSubjectsByGradeQuery(gradeId), cancellationToken);

        [HttpPost]
        [Authorize(Roles = RoleNames.Admin)]
        public async Task<ActionResult<int>> CreateGrade([FromBody] CreateGradeRequest request, CancellationToken cancellationToken)
        {
            var id = await _commandDispatcher.SendAsync(new CreateGradeCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetGradeById), new { id }, id);
        }

        [HttpPut("{id:int}")]
        [Authorize(Roles = RoleNames.Admin)]
        public Task<int> UpdateGrade([FromRoute] int id
            , [FromBody] UpdateGradeRequest request
            , CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateGradeCommand(id, request), cancellationToken);

        [HttpPost("{id:int}/toggle-active")]
        [Authorize(Roles = RoleNames.Admin)]
        public Task<ToggleActiveCurriculumItemResponse> ToggleActive([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ToggleActiveGradeCommand(id), cancellationToken);

        [HttpDelete("{id:int}")]
        [Authorize(Roles = RoleNames.Admin)]
        public async Task<IActionResult> DeleteGrade([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DeleteGradeCommand(id), cancellationToken);
            return NoContent();
        }
    }
}
