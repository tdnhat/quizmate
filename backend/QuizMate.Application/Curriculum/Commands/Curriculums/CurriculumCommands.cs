using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Commands.Curriculums
{
    public record CreateCurriculumCommand(CreateCurriculumRequest Request) : ICommand<int>;

    internal sealed class CreateCurriculumCommandHandler
        : ICommandHandler<CreateCurriculumCommand, int>
    {
        private readonly ICurriculumCommandService _service;

        public CreateCurriculumCommandHandler(ICurriculumCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(CreateCurriculumCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.Request, cancellationToken);
    }

    public record UpdateCurriculumCommand(int Id, UpdateCurriculumRequest Request) : ICommand<int>;

    internal sealed class UpdateCurriculumCommandHandler
        : ICommandHandler<UpdateCurriculumCommand, int>
    {
        private readonly ICurriculumCommandService _service;

        public UpdateCurriculumCommandHandler(ICurriculumCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(UpdateCurriculumCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    public record ToggleActiveCurriculumCommand(int Id) : ICommand<ToggleActiveCurriculumItemResponse>;

    internal sealed class ToggleActiveCurriculumCommandHandler
        : ICommandHandler<ToggleActiveCurriculumCommand, ToggleActiveCurriculumItemResponse>
    {
        private readonly ICurriculumCommandService _service;

        public ToggleActiveCurriculumCommandHandler(ICurriculumCommandService service)
        {
            _service = service;
        }

        public Task<ToggleActiveCurriculumItemResponse> HandleAsync(ToggleActiveCurriculumCommand command, CancellationToken cancellationToken) =>
            _service.ToggleActiveAsync(command.Id, cancellationToken);
    }

    public record DeleteCurriculumCommand(int Id) : ICommand;

    internal sealed class DeleteCurriculumCommandHandler
        : ICommandHandler<DeleteCurriculumCommand, Unit>
    {
        private readonly ICurriculumCommandService _service;

        public DeleteCurriculumCommandHandler(ICurriculumCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DeleteCurriculumCommand command, CancellationToken cancellationToken)
        {
            await _service.DeleteAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }
}
