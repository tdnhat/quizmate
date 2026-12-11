using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Commands.Topics
{
    public record CreateOfficialTopicCommand(CreateTopicRequest Request) : ICommand<int>;

    internal sealed class CreateOfficialTopicCommandHandler
        : ICommandHandler<CreateOfficialTopicCommand, int>
    {
        private readonly ITopicCommandService _topicCommandService;

        public CreateOfficialTopicCommandHandler(ITopicCommandService topicCommandService)
        {
            _topicCommandService = topicCommandService;
        }

        public Task<int> HandleAsync(CreateOfficialTopicCommand command, CancellationToken cancellationToken) =>
            _topicCommandService.CreateOfficialAsync(command.Request, cancellationToken);
    }

    public record UpdateOfficialTopicCommand(int Id, UpdateTopicRequest Request) : ICommand<int>;

    internal sealed class UpdateOfficialTopicCommandHandler
        : ICommandHandler<UpdateOfficialTopicCommand, int>
    {
        private readonly ITopicCommandService _topicCommandService;

        public UpdateOfficialTopicCommandHandler(ITopicCommandService topicCommandService)
        {
            _topicCommandService = topicCommandService;
        }

        public Task<int> HandleAsync(UpdateOfficialTopicCommand command, CancellationToken cancellationToken) =>
            _topicCommandService.UpdateOfficialAsync(command.Id, command.Request, cancellationToken);
    }

    public record DeleteOfficialTopicCommand(int Id) : ICommand;

    internal sealed class DeleteOfficialTopicCommandHandler
        : ICommandHandler<DeleteOfficialTopicCommand, Unit>
    {
        private readonly ITopicCommandService _topicCommandService;

        public DeleteOfficialTopicCommandHandler(ITopicCommandService topicCommandService)
        {
            _topicCommandService = topicCommandService;
        }

        public async Task<Unit> HandleAsync(DeleteOfficialTopicCommand command, CancellationToken cancellationToken)
        {
            await _topicCommandService.DeleteOfficialAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }

    public record CreateCustomTopicCommand(CreateTopicRequest Request) : ICommand<int>;

    internal sealed class CreateCustomTopicCommandHandler
        : ICommandHandler<CreateCustomTopicCommand, int>
    {
        private readonly ITopicCommandService _topicCommandService;

        public CreateCustomTopicCommandHandler(ITopicCommandService topicCommandService)
        {
            _topicCommandService = topicCommandService;
        }

        public Task<int> HandleAsync(CreateCustomTopicCommand command, CancellationToken cancellationToken) =>
            _topicCommandService.CreateCustomAsync(command.Request, cancellationToken);
    }

    public record UpdateCustomTopicCommand(int Id, UpdateTopicRequest Request) : ICommand<int>;

    internal sealed class UpdateCustomTopicCommandHandler
        : ICommandHandler<UpdateCustomTopicCommand, int>
    {
        private readonly ITopicCommandService _topicCommandService;

        public UpdateCustomTopicCommandHandler(ITopicCommandService topicCommandService)
        {
            _topicCommandService = topicCommandService;
        }

        public Task<int> HandleAsync(UpdateCustomTopicCommand command, CancellationToken cancellationToken) =>
            _topicCommandService.UpdateCustomAsync(command.Id, command.Request, cancellationToken);
    }

    public record DeleteCustomTopicCommand(int Id) : ICommand;

    internal sealed class DeleteCustomTopicCommandHandler
        : ICommandHandler<DeleteCustomTopicCommand, Unit>
    {
        private readonly ITopicCommandService _topicCommandService;

        public DeleteCustomTopicCommandHandler(ITopicCommandService topicCommandService)
        {
            _topicCommandService = topicCommandService;
        }

        public async Task<Unit> HandleAsync(DeleteCustomTopicCommand command, CancellationToken cancellationToken)
        {
            await _topicCommandService.DeleteCustomAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }

    public record ToggleActiveTopicCommand(int Id) : ICommand<ToggleActiveCurriculumItemResponse>;

    internal sealed class ToggleActiveTopicCommandHandler
        : ICommandHandler<ToggleActiveTopicCommand, ToggleActiveCurriculumItemResponse>
    {
        private readonly ITopicCommandService _topicCommandService;

        public ToggleActiveTopicCommandHandler(ITopicCommandService topicCommandService)
        {
            _topicCommandService = topicCommandService;
        }

        public Task<ToggleActiveCurriculumItemResponse> HandleAsync(ToggleActiveTopicCommand command, CancellationToken cancellationToken) =>
            _topicCommandService.ToggleActiveAsync(command.Id, cancellationToken);
    }
}
