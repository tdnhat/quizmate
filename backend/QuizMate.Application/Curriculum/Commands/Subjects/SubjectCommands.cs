using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Commands.Subjects
{
    public record CreateSubjectCommand(CreateSubjectRequest Request) : ICommand<int>;

    internal sealed class CreateSubjectCommandHandler
        : ICommandHandler<CreateSubjectCommand, int>
    {
        private readonly ISubjectCommandService _service;

        public CreateSubjectCommandHandler(ISubjectCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(CreateSubjectCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.Request, cancellationToken);
    }

    public record UpdateSubjectCommand(int Id, UpdateSubjectRequest Request) : ICommand<int>;

    internal sealed class UpdateSubjectCommandHandler
        : ICommandHandler<UpdateSubjectCommand, int>
    {
        private readonly ISubjectCommandService _service;

        public UpdateSubjectCommandHandler(ISubjectCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(UpdateSubjectCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    public record ToggleFeaturedSubjectCommand(int Id) : ICommand<int>;

    internal sealed class ToggleFeaturedSubjectCommandHandler
        : ICommandHandler<ToggleFeaturedSubjectCommand, int>
    {
        private readonly ISubjectCommandService _service;

        public ToggleFeaturedSubjectCommandHandler(ISubjectCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(ToggleFeaturedSubjectCommand command, CancellationToken cancellationToken) =>
            _service.ToggleFeaturedAsync(command.Id, cancellationToken);
    }

    public record ToggleActiveSubjectCommand(int Id) : ICommand<ToggleActiveCurriculumItemResponse>;

    internal sealed class ToggleActiveSubjectCommandHandler
        : ICommandHandler<ToggleActiveSubjectCommand, ToggleActiveCurriculumItemResponse>
    {
        private readonly ISubjectCommandService _service;

        public ToggleActiveSubjectCommandHandler(ISubjectCommandService service)
        {
            _service = service;
        }

        public Task<ToggleActiveCurriculumItemResponse> HandleAsync(ToggleActiveSubjectCommand command, CancellationToken cancellationToken) =>
            _service.ToggleActiveAsync(command.Id, cancellationToken);
    }

    public record ReorderSubjectsCommand(ReorderSubjectsRequest Request) : ICommand;

    internal sealed class ReorderSubjectsCommandHandler
        : ICommandHandler<ReorderSubjectsCommand, Unit>
    {
        private readonly ISubjectCommandService _service;

        public ReorderSubjectsCommandHandler(ISubjectCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(ReorderSubjectsCommand command, CancellationToken cancellationToken)
        {
            await _service.ReorderAsync(command.Request, cancellationToken);
            return Unit.Value;
        }
    }

    public record DeleteSubjectCommand(int Id) : ICommand;

    internal sealed class DeleteSubjectCommandHandler
        : ICommandHandler<DeleteSubjectCommand, Unit>
    {
        private readonly ISubjectCommandService _service;

        public DeleteSubjectCommandHandler(ISubjectCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DeleteSubjectCommand command, CancellationToken cancellationToken)
        {
            await _service.DeleteAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }
}
