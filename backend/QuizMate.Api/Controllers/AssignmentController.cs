using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Assignments.Commands.Assignments;
using QuizMate.Application.Assignments.Queries.Assignments;
using QuizMate.Contracts.Assignments.Requests;
using QuizMate.Contracts.Assignments.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Constants;

namespace QuizMate.Api.Controllers
{
    [Route("api/assignments")]
    [ApiController]
    [Authorize]
    public sealed class AssignmentController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public AssignmentController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpGet("submissions")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<PagingResult<ManagedSubmissionResponse>> GetManagedSubmissions(
            [FromQuery] ListManagedSubmissionsRequest request, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetManagedSubmissionsQuery(request), cancellationToken);

        [HttpGet("mine")]
        public Task<PagingResult<AssignmentResponse>> GetMyAssignments([FromQuery] ListMyAssignmentsRequest request, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetMyAssignmentsQuery(request), cancellationToken);

        [HttpGet("{id:int}")]
        public Task<AssignmentResponse> GetAssignmentById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetAssignmentByIdQuery(id), cancellationToken);

        [HttpGet("{id:int}/take")]
        public Task<TakeQuizResponse> TakeAssignment([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetAssignmentTakeQuizQuery(id), cancellationToken);

        [HttpPut("{id:int}")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<int> UpdateAssignment([FromRoute] int id
            , [FromBody] UpdateAssignmentRequest request
            , CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateAssignmentCommand(id, request), cancellationToken);

        [HttpPost("{id:int}/close")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<int> CloseAssignment([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new CloseAssignmentCommand(id), cancellationToken);

        [HttpPost("{id:int}/reopen")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<int> ReopenAssignment([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ReopenAssignmentCommand(id), cancellationToken);

        [HttpDelete("{id:int}")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public async Task<IActionResult> DeleteAssignment([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DeleteAssignmentCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpGet("{id:int}/submissions")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<List<AssignmentSubmissionSummaryResponse>> GetSubmissions([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetAssignmentSubmissionsQuery(id), cancellationToken);
    }
}
