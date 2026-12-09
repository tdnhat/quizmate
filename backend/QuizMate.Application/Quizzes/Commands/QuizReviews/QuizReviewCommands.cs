using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizReviews.Requests;
using QuizMate.Contracts.QuizReviews.Responses;

namespace QuizMate.Application.Quizzes.Commands.QuizReviews
{
    public record SubmitQuizReviewCommand(int QuizId, SubmitQuizReviewRequest Request) : ICommand<QuizReviewResponse>;

    internal sealed class SubmitQuizReviewCommandHandler
        : ICommandHandler<SubmitQuizReviewCommand, QuizReviewResponse>
    {
        private readonly IQuizReviewCommandService _service;

        public SubmitQuizReviewCommandHandler(IQuizReviewCommandService service)
        {
            _service = service;
        }

        public Task<QuizReviewResponse> HandleAsync(SubmitQuizReviewCommand command, CancellationToken cancellationToken) =>
            _service.SubmitAsync(command.QuizId, command.Request, cancellationToken);
    }

    public record UpdateQuizReviewCommand(int QuizId, int ReviewId, UpdateQuizReviewRequest Request) : ICommand<QuizReviewResponse>;

    internal sealed class UpdateQuizReviewCommandHandler
        : ICommandHandler<UpdateQuizReviewCommand, QuizReviewResponse>
    {
        private readonly IQuizReviewCommandService _service;

        public UpdateQuizReviewCommandHandler(IQuizReviewCommandService service)
        {
            _service = service;
        }

        public Task<QuizReviewResponse> HandleAsync(UpdateQuizReviewCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.QuizId, command.ReviewId, command.Request, cancellationToken);
    }

    public record DeleteQuizReviewCommand(int QuizId, int ReviewId) : ICommand;

    internal sealed class DeleteQuizReviewCommandHandler
        : ICommandHandler<DeleteQuizReviewCommand, Unit>
    {
        private readonly IQuizReviewCommandService _service;

        public DeleteQuizReviewCommandHandler(IQuizReviewCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DeleteQuizReviewCommand command, CancellationToken cancellationToken)
        {
            await _service.DeleteAsync(command.QuizId, command.ReviewId, cancellationToken);
            return Unit.Value;
        }
    }
}
