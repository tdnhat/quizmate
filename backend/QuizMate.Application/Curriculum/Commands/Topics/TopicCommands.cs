using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Commands.Topics
{
    public record CreateOfficialTopicCommand(CreateTopicRequest Request) : ICommand<int>;

    internal sealed class CreateOfficialTopicCommandHandler
        : ICommandHandler<CreateOfficialTopicCommand, int>
    {
        private readonly ITopicCommandService _service;

        public CreateOfficialTopicCommandHandler(ITopicCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(CreateOfficialTopicCommand command, CancellationToken cancellationToken) =>
            _service.CreateOfficialAsync(command.Request, cancellationToken);
    }

    public record UpdateOfficialTopicCommand(int Id, UpdateTopicRequest Request) : ICommand<int>;

    internal sealed class UpdateOfficialTopicCommandHandler
        : ICommandHandler<UpdateOfficialTopicCommand, int>
    {
        private readonly ITopicCommandService _service;

        public UpdateOfficialTopicCommandHandler(ITopicCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(UpdateOfficialTopicCommand command, CancellationToken cancellationToken) =>
            _service.UpdateOfficialAsync(command.Id, command.Request, cancellationToken);
    }

    public record DeleteOfficialTopicCommand(int Id) : ICommand;

    internal sealed class DeleteOfficialTopicCommandHandler
        : ICommandHandler<DeleteOfficialTopicCommand, Unit>
    {
        private readonly ITopicCommandService _service;

        public DeleteOfficialTopicCommandHandler(ITopicCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DeleteOfficialTopicCommand command, CancellationToken cancellationToken)
        {
            await _service.DeleteOfficialAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }

    public record CreateCustomTopicCommand(CreateTopicRequest Request) : ICommand<int>;

    internal sealed class CreateCustomTopicCommandHandler
        : ICommandHandler<CreateCustomTopicCommand, int>
    {
        private readonly ITopicCommandService _service;

        public CreateCustomTopicCommandHandler(ITopicCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(CreateCustomTopicCommand command, CancellationToken cancellationToken) =>
            _service.CreateCustomAsync(command.Request, cancellationToken);
    }

    public record UpdateCustomTopicCommand(int Id, UpdateTopicRequest Request) : ICommand<int>;

    internal sealed class UpdateCustomTopicCommandHandler
        : ICommandHandler<UpdateCustomTopicCommand, int>
    {
        private readonly ITopicCommandService _service;

        public UpdateCustomTopicCommandHandler(ITopicCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(UpdateCustomTopicCommand command, CancellationToken cancellationToken) =>
            _service.UpdateCustomAsync(command.Id, command.Request, cancellationToken);
    }

    public record DeleteCustomTopicCommand(int Id) : ICommand;

    internal sealed class DeleteCustomTopicCommandHandler
        : ICommandHandler<DeleteCustomTopicCommand, Unit>
    {
        private readonly ITopicCommandService _service;

        public DeleteCustomTopicCommandHandler(ITopicCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DeleteCustomTopicCommand command, CancellationToken cancellationToken)
        {
            await _service.DeleteCustomAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }

    public record ToggleActiveTopicCommand(int Id) : ICommand<ToggleActiveCurriculumItemResponse>;

    internal sealed class ToggleActiveTopicCommandHandler
        : ICommandHandler<ToggleActiveTopicCommand, ToggleActiveCurriculumItemResponse>
    {
        private readonly ITopicCommandService _service;

        public ToggleActiveTopicCommandHandler(ITopicCommandService service)
        {
            _service = service;
        }

        public Task<ToggleActiveCurriculumItemResponse> HandleAsync(ToggleActiveTopicCommand command, CancellationToken cancellationToken) =>
            _service.ToggleActiveAsync(command.Id, cancellationToken);
    }
}
