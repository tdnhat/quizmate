using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.SavedQuizzes;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quiz;

namespace QuizMate.Api.Controllers
{
    [ApiController]
    [Route("api/saved-quizzes")]
    [Authorize]
    public class SavedQuizController : ControllerBase
    {
        private readonly ICommandDispatcher _commands;
        private readonly IQueryDispatcher _queries;

        public SavedQuizController(ICommandDispatcher commands
            , IQueryDispatcher queries)
        {
            _commands = commands;
            _queries = queries;
        }

        [HttpPost("{quizId:int}/toggle")]
        public async Task<SavedQuizStatusResponse> ToggleSaveQuiz(int quizId, CancellationToken cancellationToken) =>
            new(await _commands.SendAsync(new ToggleSavedQuizCommand(quizId), cancellationToken));

        [HttpGet("is-saved/{quizId:int}")]
        public async Task<SavedQuizStatusResponse> IsQuizSaved(int quizId, CancellationToken cancellationToken) =>
            new(await _queries.QueryAsync(new IsQuizSavedQuery(quizId), cancellationToken));

        [HttpGet]
        public Task<PagingResult<QuizSummaryResponse>> GetSavedQuizzes([FromQuery] QuizQueryObject queryObject, CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetSavedQuizzesQuery(queryObject), cancellationToken);
    }
}
