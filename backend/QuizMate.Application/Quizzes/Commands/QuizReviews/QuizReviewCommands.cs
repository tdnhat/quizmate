using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizReviews.Requests;

namespace QuizMate.Application.Quizzes.Commands.QuizReviews
{
    public record SubmitQuizReviewCommand(int QuizId, SubmitQuizReviewRequest Request) : ICommand<int>;

    internal sealed class SubmitQuizReviewCommandHandler
        : ICommandHandler<SubmitQuizReviewCommand, int>
    {
        private readonly IQuizReviewCommandService _quizReviewCommandService;

        public SubmitQuizReviewCommandHandler(IQuizReviewCommandService quizReviewCommandService)
        {
            _quizReviewCommandService = quizReviewCommandService;
        }

        public Task<int> HandleAsync(SubmitQuizReviewCommand command, CancellationToken cancellationToken) =>
            _quizReviewCommandService.SubmitAsync(command.QuizId, command.Request, cancellationToken);
    }

    public record UpdateQuizReviewCommand(int QuizId, int ReviewId, UpdateQuizReviewRequest Request) : ICommand<int>;

    internal sealed class UpdateQuizReviewCommandHandler
        : ICommandHandler<UpdateQuizReviewCommand, int>
    {
        private readonly IQuizReviewCommandService _quizReviewCommandService;

        public UpdateQuizReviewCommandHandler(IQuizReviewCommandService quizReviewCommandService)
        {
            _quizReviewCommandService = quizReviewCommandService;
        }

        public Task<int> HandleAsync(UpdateQuizReviewCommand command, CancellationToken cancellationToken) =>
            _quizReviewCommandService.UpdateAsync(command.QuizId, command.ReviewId, command.Request, cancellationToken);
    }

    public record DeleteQuizReviewCommand(int QuizId, int ReviewId) : ICommand;

    internal sealed class DeleteQuizReviewCommandHandler
        : ICommandHandler<DeleteQuizReviewCommand, Unit>
    {
        private readonly IQuizReviewCommandService _quizReviewCommandService;

        public DeleteQuizReviewCommandHandler(IQuizReviewCommandService quizReviewCommandService)
        {
            _quizReviewCommandService = quizReviewCommandService;
        }

        public async Task<Unit> HandleAsync(DeleteQuizReviewCommand command, CancellationToken cancellationToken)
        {
            await _quizReviewCommandService.DeleteAsync(command.QuizId, command.ReviewId, cancellationToken);
            return Unit.Value;
        }
    }
}
