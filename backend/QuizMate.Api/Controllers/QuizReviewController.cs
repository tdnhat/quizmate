using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Quizzes.Commands.QuizReviews;
using QuizMate.Application.Quizzes.Queries.QuizReviews;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuizReviews.Requests;
using QuizMate.Contracts.QuizReviews.Responses;

namespace QuizMate.Api.Controllers
{
    [ApiController]
    [Route("api/quizzes/{quizId:int}/reviews")]
    [Authorize]
    public sealed class QuizReviewController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public QuizReviewController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpGet]
        [AllowAnonymous]
        public Task<PagingResult<QuizReviewResponse>> GetReviews(
            [FromRoute] int quizId,
            [FromQuery] PagingRequest request,
            CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizReviewsQuery(quizId, request), cancellationToken);

        [HttpGet("{reviewId:int}")]
        [AllowAnonymous]
        public Task<QuizReviewResponse> GetReview([FromRoute] int quizId, [FromRoute] int reviewId, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizReviewByIdQuery(quizId, reviewId), cancellationToken);

        [HttpGet("summary")]
        [AllowAnonymous]
        public Task<GetQuizReviewSummaryResponse> GetSummary([FromRoute] int quizId, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizReviewSummaryQuery(quizId), cancellationToken);

        [HttpPost]
        public async Task<ActionResult<QuizReviewResponse>> Submit(
            [FromRoute] int quizId,
            [FromBody] SubmitQuizReviewRequest request,
            CancellationToken cancellationToken)
        {
            var review = await _commandDispatcher.SendAsync(new SubmitQuizReviewCommand(quizId, request), cancellationToken);
            return CreatedAtAction(nameof(GetReview), new { quizId, reviewId = review.Id }, review);
        }

        [HttpPut("{reviewId:int}")]
        public Task<QuizReviewResponse> Update(
            [FromRoute] int quizId,
            [FromRoute] int reviewId,
            [FromBody] UpdateQuizReviewRequest request,
            CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateQuizReviewCommand(quizId, reviewId, request), cancellationToken);

        [HttpDelete("{reviewId:int}")]
        public async Task<IActionResult> Delete([FromRoute] int quizId, [FromRoute] int reviewId, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DeleteQuizReviewCommand(quizId, reviewId), cancellationToken);
            return NoContent();
        }
    }
}
