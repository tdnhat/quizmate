using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Result;

namespace QuizMate.Application.Results
{
    public record SubmitResultCommand(CreateResultRequestDto Request) : ICommand<ResultDto>;

    internal sealed class SubmitResultHandler(ResultService service) : ICommandHandler<SubmitResultCommand, ResultDto>
    {
        public Task<ResultDto> HandleAsync(SubmitResultCommand command, CancellationToken cancellationToken) =>
            service.SubmitAsync(command.Request, cancellationToken);
    }
}
