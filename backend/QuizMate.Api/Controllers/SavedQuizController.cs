using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.SavedQuizzes;
using QuizMate.Contracts.Quiz;

namespace QuizMate.Api.Controllers
{
    [ApiController]
    [Route("api/saved-quizzes")]
    [Authorize]
    public class SavedQuizController(ICommandDispatcher commands, IQueryDispatcher queries) : ControllerBase
    {
        [HttpPost("{quizId}/toggle")]
        public async Task<IActionResult> ToggleSaveQuiz(string quizId, CancellationToken cancellationToken) =>
            Ok(new { isSaved = await commands.SendAsync(new ToggleSavedQuizCommand(quizId), cancellationToken) });

        [HttpGet("is-saved/{quizId}")]
        public async Task<IActionResult> IsQuizSaved(string quizId, CancellationToken cancellationToken) =>
            Ok(new { isSaved = await queries.QueryAsync(new IsQuizSavedQuery(quizId), cancellationToken) });

        [HttpGet]
        public async Task<ActionResult<List<QuizSummaryDto>>> GetSavedQuizzes([FromQuery] QuizQueryObject queryObject, CancellationToken cancellationToken) =>
            Ok(await queries.QueryAsync(new GetSavedQuizzesQuery(queryObject), cancellationToken));
    }
}
