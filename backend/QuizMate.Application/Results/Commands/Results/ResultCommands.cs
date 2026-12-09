using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;

namespace QuizMate.Application.Results.Commands.Results
{
    public record SubmitResultCommand(SubmitResultRequest Request) : ICommand<ResultResponse>;

    internal sealed class SubmitResultCommandHandler
        : ICommandHandler<SubmitResultCommand, ResultResponse>
    {
        private readonly IResultCommandService _service;

        public SubmitResultCommandHandler(IResultCommandService service)
        {
            _service = service;
        }

        public Task<ResultResponse> HandleAsync(SubmitResultCommand command, CancellationToken cancellationToken) =>
            _service.SubmitAsync(command.Request, cancellationToken);
    }
}
