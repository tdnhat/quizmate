using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Commands.Grades
{
    public record CreateGradeCommand(CreateGradeRequest Request) : ICommand<int>;

    internal sealed class CreateGradeCommandHandler
        : ICommandHandler<CreateGradeCommand, int>
    {
        private readonly IGradeCommandService _service;

        public CreateGradeCommandHandler(IGradeCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(CreateGradeCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.Request, cancellationToken);
    }

    public record UpdateGradeCommand(int Id, UpdateGradeRequest Request) : ICommand<int>;

    internal sealed class UpdateGradeCommandHandler
        : ICommandHandler<UpdateGradeCommand, int>
    {
        private readonly IGradeCommandService _service;

        public UpdateGradeCommandHandler(IGradeCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(UpdateGradeCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    public record ToggleActiveGradeCommand(int Id) : ICommand<ToggleActiveCurriculumItemResponse>;

    internal sealed class ToggleActiveGradeCommandHandler
        : ICommandHandler<ToggleActiveGradeCommand, ToggleActiveCurriculumItemResponse>
    {
        private readonly IGradeCommandService _service;

        public ToggleActiveGradeCommandHandler(IGradeCommandService service)
        {
            _service = service;
        }

        public Task<ToggleActiveCurriculumItemResponse> HandleAsync(ToggleActiveGradeCommand command, CancellationToken cancellationToken) =>
            _service.ToggleActiveAsync(command.Id, cancellationToken);
    }

    public record DeleteGradeCommand(int Id) : ICommand;

    internal sealed class DeleteGradeCommandHandler
        : ICommandHandler<DeleteGradeCommand, Unit>
    {
        private readonly IGradeCommandService _service;

        public DeleteGradeCommandHandler(IGradeCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DeleteGradeCommand command, CancellationToken cancellationToken)
        {
            await _service.DeleteAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }
}
