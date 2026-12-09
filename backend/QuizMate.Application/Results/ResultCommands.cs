using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Result;

namespace QuizMate.Application.Results
{
    public record SubmitResultCommand(CreateResultRequestDto Request) : ICommand<ResultResponse>;

    internal sealed class SubmitResultHandler : ICommandHandler<SubmitResultCommand, ResultResponse>
    {
        private readonly IResultService _service;

        public SubmitResultHandler(IResultService service)
        {
            _service = service;
        }

        public Task<ResultResponse> HandleAsync(SubmitResultCommand command, CancellationToken cancellationToken) =>
            _service.SubmitAsync(command.Request, cancellationToken);
    }
}
