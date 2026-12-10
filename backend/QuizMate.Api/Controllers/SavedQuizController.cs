using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Quizzes.Commands.SavedQuizzes;
using QuizMate.Application.Quizzes.Queries.SavedQuizzes;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.SavedQuizzes.Responses;

namespace QuizMate.Api.Controllers
{
    [ApiController]
    [Route("api/saved-quizzes")]
    [Authorize]
    public sealed class SavedQuizController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public SavedQuizController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpPost("{quizId:int}/toggle")]
        public Task<SavedQuizStatusResponse> ToggleSaveQuiz([FromRoute] int quizId, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ToggleSavedQuizCommand(quizId), cancellationToken);

        [HttpGet("{quizId:int}/status")]
        [HttpGet("is-saved/{quizId:int}")] // Compatibility route
        public Task<SavedQuizStatusResponse> GetSavedQuizStatus([FromRoute] int quizId, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetSavedQuizStatusQuery(quizId), cancellationToken);

        [HttpGet]
        public Task<PagingResult<QuizSummaryResponse>> GetSavedQuizzes([FromQuery] ListQuizzesRequest queryObject, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetSavedQuizzesQuery(queryObject), cancellationToken);
    }
}
