using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Result;

namespace QuizMate.Application.Results
{
    public record SubmitResultCommand(CreateResultRequestDto Request) : ICommand<ResultDto>;

    internal sealed class SubmitResultHandler : ICommandHandler<SubmitResultCommand, ResultDto>
    {
        private readonly IResultService _service;

        public SubmitResultHandler(IResultService service)
        {
            _service = service;
        }

        public Task<ResultDto> HandleAsync(SubmitResultCommand command, CancellationToken cancellationToken) =>
            _service.SubmitAsync(command.Request, cancellationToken);
    }
}
