using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Results.Requests;

namespace QuizMate.Application.Results.Commands.Results
{
    public record SubmitResultCommand(SubmitResultRequest Request) : ICommand<int>;

    internal sealed class SubmitResultCommandHandler
        : ICommandHandler<SubmitResultCommand, int>
    {
        private readonly IResultCommandService _service;

        public SubmitResultCommandHandler(IResultCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(SubmitResultCommand command, CancellationToken cancellationToken) =>
            _service.SubmitAsync(command.Request, cancellationToken);
    }
}
