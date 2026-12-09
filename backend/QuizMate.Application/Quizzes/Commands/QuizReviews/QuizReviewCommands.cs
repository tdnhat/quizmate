using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizReviews.Requests;
using QuizMate.Contracts.QuizReviews.Responses;

namespace QuizMate.Application.Quizzes.Commands.QuizReviews
{
    public record SubmitQuizReviewCommand(int QuizId, SubmitQuizReviewRequest Request) : ICommand<QuizReviewResponse>;

    internal sealed class SubmitQuizReviewCommandHandler(QuizReviewCommandService service)
        : ICommandHandler<SubmitQuizReviewCommand, QuizReviewResponse>
    {
        public Task<QuizReviewResponse> HandleAsync(SubmitQuizReviewCommand command, CancellationToken cancellationToken) =>
            service.SubmitAsync(command.QuizId, command.Request, cancellationToken);
    }

    public record UpdateQuizReviewCommand(int QuizId, int ReviewId, UpdateQuizReviewRequest Request) : ICommand<QuizReviewResponse>;

    internal sealed class UpdateQuizReviewCommandHandler(QuizReviewCommandService service)
        : ICommandHandler<UpdateQuizReviewCommand, QuizReviewResponse>
    {
        public Task<QuizReviewResponse> HandleAsync(UpdateQuizReviewCommand command, CancellationToken cancellationToken) =>
            service.UpdateAsync(command.QuizId, command.ReviewId, command.Request, cancellationToken);
    }

    public record DeleteQuizReviewCommand(int QuizId, int ReviewId) : ICommand;

    internal sealed class DeleteQuizReviewCommandHandler(QuizReviewCommandService service)
        : ICommandHandler<DeleteQuizReviewCommand, Unit>
    {
        public async Task<Unit> HandleAsync(DeleteQuizReviewCommand command, CancellationToken cancellationToken)
        {
            await service.DeleteAsync(command.QuizId, command.ReviewId, cancellationToken);
            return Unit.Value;
        }
    }
}
