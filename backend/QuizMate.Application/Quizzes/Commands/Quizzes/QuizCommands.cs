using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    public record CreateQuizCommand(CreateQuizRequest Request) : ICommand<QuizResponse>;

    internal sealed class CreateQuizCommandHandler
        : ICommandHandler<CreateQuizCommand, QuizResponse>
    {
        private readonly IQuizCommandService _service;

        public CreateQuizCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<QuizResponse> HandleAsync(CreateQuizCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.Request, cancellationToken);
    }

    public record UpdateQuizCommand(int Id, UpdateQuizRequest Request) : ICommand<QuizResponse>;

    internal sealed class UpdateQuizCommandHandler
        : ICommandHandler<UpdateQuizCommand, QuizResponse>
    {
        private readonly IQuizCommandService _service;

        public UpdateQuizCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<QuizResponse> HandleAsync(UpdateQuizCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    public record DeleteQuizCommand(int Id) : ICommand;

    internal sealed class DeleteQuizCommandHandler
        : ICommandHandler<DeleteQuizCommand, Unit>
    {
        private readonly IQuizCommandService _service;

        public DeleteQuizCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DeleteQuizCommand command, CancellationToken cancellationToken)
        {
            await _service.DeleteAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }
}
