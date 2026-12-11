using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Results.Requests;

namespace QuizMate.Application.Results.Commands.Results
{
    public record SubmitResultCommand(SubmitResultRequest Request) : ICommand<int>;

    internal sealed class SubmitResultCommandHandler
        : ICommandHandler<SubmitResultCommand, int>
    {
        private readonly IResultCommandService _resultCommandService;

        public SubmitResultCommandHandler(IResultCommandService resultCommandService)
        {
            _resultCommandService = resultCommandService;
        }

        public Task<int> HandleAsync(SubmitResultCommand command, CancellationToken cancellationToken) =>
            _resultCommandService.SubmitAsync(command.Request, cancellationToken);
    }
}
