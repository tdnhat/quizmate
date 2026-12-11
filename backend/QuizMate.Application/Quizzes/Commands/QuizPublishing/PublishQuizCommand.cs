using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Commands.QuizPublishing
{
    public record PublishQuizCommand(int QuizId, uint? ExpectedDraftVersion) : ICommand<QuizPublishResponse>;

    internal sealed class PublishQuizCommandHandler : ICommandHandler<PublishQuizCommand, QuizPublishResponse>
    {
        private readonly IQuizPublishCommandService _quizPublishCommandService;

        public PublishQuizCommandHandler(IQuizPublishCommandService quizPublishCommandService)
        {
            _quizPublishCommandService = quizPublishCommandService;
        }

        public Task<QuizPublishResponse> HandleAsync(PublishQuizCommand command, CancellationToken cancellationToken) =>
            _quizPublishCommandService.PublishAsync(command.QuizId, command.ExpectedDraftVersion, cancellationToken);
    }
}
