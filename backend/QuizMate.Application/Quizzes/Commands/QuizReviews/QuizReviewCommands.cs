using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizReviews.Requests;

namespace QuizMate.Application.Quizzes.Commands.QuizReviews
{
    public record SubmitQuizReviewCommand(int QuizId, SubmitQuizReviewRequest Request) : ICommand<int>;

    internal sealed class SubmitQuizReviewCommandHandler
        : ICommandHandler<SubmitQuizReviewCommand, int>
    {
        private readonly IQuizReviewCommandService _service;

        public SubmitQuizReviewCommandHandler(IQuizReviewCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(SubmitQuizReviewCommand command, CancellationToken cancellationToken) =>
            _service.SubmitAsync(command.QuizId, command.Request, cancellationToken);
    }

    public record UpdateQuizReviewCommand(int QuizId, int ReviewId, UpdateQuizReviewRequest Request) : ICommand<int>;

    internal sealed class UpdateQuizReviewCommandHandler
        : ICommandHandler<UpdateQuizReviewCommand, int>
    {
        private readonly IQuizReviewCommandService _service;

        public UpdateQuizReviewCommandHandler(IQuizReviewCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(UpdateQuizReviewCommand command, CancellationToken cancellationToken) =>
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
