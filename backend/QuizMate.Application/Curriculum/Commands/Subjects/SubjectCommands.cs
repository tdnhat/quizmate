using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Commands.Subjects
{
    public record CreateSubjectCommand(CreateSubjectRequest Request) : ICommand<int>;

    internal sealed class CreateSubjectCommandHandler
        : ICommandHandler<CreateSubjectCommand, int>
    {
        private readonly ISubjectCommandService _subjectCommandService;

        public CreateSubjectCommandHandler(ISubjectCommandService subjectCommandService)
        {
            _subjectCommandService = subjectCommandService;
        }

        public Task<int> HandleAsync(CreateSubjectCommand command, CancellationToken cancellationToken) =>
            _subjectCommandService.CreateAsync(command.Request, cancellationToken);
    }

    public record UpdateSubjectCommand(int Id, UpdateSubjectRequest Request) : ICommand<int>;

    internal sealed class UpdateSubjectCommandHandler
        : ICommandHandler<UpdateSubjectCommand, int>
    {
        private readonly ISubjectCommandService _subjectCommandService;

        public UpdateSubjectCommandHandler(ISubjectCommandService subjectCommandService)
        {
            _subjectCommandService = subjectCommandService;
        }

        public Task<int> HandleAsync(UpdateSubjectCommand command, CancellationToken cancellationToken) =>
            _subjectCommandService.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    public record ToggleFeaturedSubjectCommand(int Id) : ICommand<int>;

    internal sealed class ToggleFeaturedSubjectCommandHandler
        : ICommandHandler<ToggleFeaturedSubjectCommand, int>
    {
        private readonly ISubjectCommandService _subjectCommandService;

        public ToggleFeaturedSubjectCommandHandler(ISubjectCommandService subjectCommandService)
        {
            _subjectCommandService = subjectCommandService;
        }

        public Task<int> HandleAsync(ToggleFeaturedSubjectCommand command, CancellationToken cancellationToken) =>
            _subjectCommandService.ToggleFeaturedAsync(command.Id, cancellationToken);
    }

    public record ToggleActiveSubjectCommand(int Id) : ICommand<ToggleActiveCurriculumItemResponse>;

    internal sealed class ToggleActiveSubjectCommandHandler
        : ICommandHandler<ToggleActiveSubjectCommand, ToggleActiveCurriculumItemResponse>
    {
        private readonly ISubjectCommandService _subjectCommandService;

        public ToggleActiveSubjectCommandHandler(ISubjectCommandService subjectCommandService)
        {
            _subjectCommandService = subjectCommandService;
        }

        public Task<ToggleActiveCurriculumItemResponse> HandleAsync(ToggleActiveSubjectCommand command, CancellationToken cancellationToken) =>
            _subjectCommandService.ToggleActiveAsync(command.Id, cancellationToken);
    }

    public record ReorderSubjectsCommand(ReorderSubjectsRequest Request) : ICommand;

    internal sealed class ReorderSubjectsCommandHandler
        : ICommandHandler<ReorderSubjectsCommand, Unit>
    {
        private readonly ISubjectCommandService _subjectCommandService;

        public ReorderSubjectsCommandHandler(ISubjectCommandService subjectCommandService)
        {
            _subjectCommandService = subjectCommandService;
        }

        public async Task<Unit> HandleAsync(ReorderSubjectsCommand command, CancellationToken cancellationToken)
        {
            await _subjectCommandService.ReorderAsync(command.Request, cancellationToken);
            return Unit.Value;
        }
    }

    public record DeleteSubjectCommand(int Id) : ICommand;

    internal sealed class DeleteSubjectCommandHandler
        : ICommandHandler<DeleteSubjectCommand, Unit>
    {
        private readonly ISubjectCommandService _subjectCommandService;

        public DeleteSubjectCommandHandler(ISubjectCommandService subjectCommandService)
        {
            _subjectCommandService = subjectCommandService;
        }

        public async Task<Unit> HandleAsync(DeleteSubjectCommand command, CancellationToken cancellationToken)
        {
            await _subjectCommandService.DeleteAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }
}
