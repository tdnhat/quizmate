using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.QuestionBank.Commands.QuestionBank;
using QuizMate.Application.QuestionBank.Queries.QuestionBank;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuestionBank.Requests;
using QuizMate.Contracts.QuestionBank.Responses;
using QuizMate.Domain.Constants;

namespace QuizMate.Api.Controllers
{
    [Route("api/question-bank")]
    [ApiController]
    [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
    public sealed class QuestionBankController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public QuestionBankController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpGet]
        public Task<PagingResult<QuestionBankItemResponse>> GetItems([FromQuery] ListQuestionBankRequest request, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuestionBankItemsQuery(request), cancellationToken);

        [HttpGet("{id:int}")]
        public Task<QuestionBankItemResponse> GetItemById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuestionBankItemByIdQuery(id), cancellationToken);

        [HttpPost]
        public async Task<ActionResult<int>> CreateItem([FromBody] CreateQuestionBankItemRequest request, CancellationToken cancellationToken)
        {
            var id = await _commandDispatcher.SendAsync(new CreateQuestionBankItemCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetItemById), new { id }, id);
        }

        [HttpPut("{id:int}")]
        public Task<int> UpdateItem([FromRoute] int id
            , [FromBody] UpdateQuestionBankItemRequest request
            , CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateQuestionBankItemCommand(id, request), cancellationToken);

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteItem([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DeleteQuestionBankItemCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpPost("matrix-availability")]
        public Task<MatrixAvailabilityResponse> GetMatrixAvailability(
            [FromBody] MatrixAvailabilityRequest request,
            CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetMatrixAvailabilityQuery(request), cancellationToken);
    }
}
