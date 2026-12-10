using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Commands.QuizPublishing
{
    public record PublishQuizCommand(int QuizId, uint? ExpectedDraftVersion) : ICommand<QuizPublishResponse>;

    internal sealed class PublishQuizCommandHandler : ICommandHandler<PublishQuizCommand, QuizPublishResponse>
    {
        private readonly IQuizPublishCommandService _service;

        public PublishQuizCommandHandler(IQuizPublishCommandService service)
        {
            _service = service;
        }

        public Task<QuizPublishResponse> HandleAsync(PublishQuizCommand command, CancellationToken cancellationToken) =>
            _service.PublishAsync(command.QuizId, command.ExpectedDraftVersion, cancellationToken);
    }
}
