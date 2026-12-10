using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Assignments.Requests;

namespace QuizMate.Application.Assignments.Commands.Assignments
{
    public record CreateAssignmentCommand(int ClassroomId, CreateAssignmentRequest Request) : ICommand<int>;

    internal sealed class CreateAssignmentCommandHandler
        : ICommandHandler<CreateAssignmentCommand, int>
    {
        private readonly IAssignmentCommandService _service;

        public CreateAssignmentCommandHandler(IAssignmentCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(CreateAssignmentCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.ClassroomId, command.Request, cancellationToken);
    }

    public record UpdateAssignmentCommand(int Id, UpdateAssignmentRequest Request) : ICommand<int>;

    internal sealed class UpdateAssignmentCommandHandler
        : ICommandHandler<UpdateAssignmentCommand, int>
    {
        private readonly IAssignmentCommandService _service;

        public UpdateAssignmentCommandHandler(IAssignmentCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(UpdateAssignmentCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    public record CloseAssignmentCommand(int Id) : ICommand<int>;

    internal sealed class CloseAssignmentCommandHandler
        : ICommandHandler<CloseAssignmentCommand, int>
    {
        private readonly IAssignmentCommandService _service;

        public CloseAssignmentCommandHandler(IAssignmentCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(CloseAssignmentCommand command, CancellationToken cancellationToken) =>
            _service.CloseAsync(command.Id, cancellationToken);
    }

    public record ReopenAssignmentCommand(int Id) : ICommand<int>;

    internal sealed class ReopenAssignmentCommandHandler
        : ICommandHandler<ReopenAssignmentCommand, int>
    {
        private readonly IAssignmentCommandService _service;

        public ReopenAssignmentCommandHandler(IAssignmentCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(ReopenAssignmentCommand command, CancellationToken cancellationToken) =>
            _service.ReopenAsync(command.Id, cancellationToken);
    }

    public record DeleteAssignmentCommand(int Id) : ICommand;

    internal sealed class DeleteAssignmentCommandHandler
        : ICommandHandler<DeleteAssignmentCommand, Unit>
    {
        private readonly IAssignmentCommandService _service;

        public DeleteAssignmentCommandHandler(IAssignmentCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DeleteAssignmentCommand command, CancellationToken cancellationToken)
        {
            await _service.DeleteAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }
}
