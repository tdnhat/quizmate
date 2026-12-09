using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Category;

namespace QuizMate.Application.Categories
{
    public record CreateCategoryCommand(CreateCategoryRequestDto Request) : ICommand<CategoryDto>;

    public record UpdateCategoryCommand(int Id, UpdateCategoryRequestDto Request) : ICommand<CategoryDto>;

    public record ToggleFeaturedCategoryCommand(int Id) : ICommand<CategoryDto>;

    public record DeleteCategoryCommand(int Id) : ICommand;

    internal sealed class CreateCategoryHandler : ICommandHandler<CreateCategoryCommand, CategoryDto>
    {
        private readonly ICategoryService _service;

        public CreateCategoryHandler(ICategoryService service)
        {
            _service = service;
        }

        public Task<CategoryDto> HandleAsync(CreateCategoryCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.Request, cancellationToken);
    }

    internal sealed class UpdateCategoryHandler : ICommandHandler<UpdateCategoryCommand, CategoryDto>
    {
        private readonly ICategoryService _service;

        public UpdateCategoryHandler(ICategoryService service)
        {
            _service = service;
        }

        public Task<CategoryDto> HandleAsync(UpdateCategoryCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    internal sealed class ToggleFeaturedCategoryHandler : ICommandHandler<ToggleFeaturedCategoryCommand, CategoryDto>
    {
        private readonly ICategoryService _service;

        public ToggleFeaturedCategoryHandler(ICategoryService service)
        {
            _service = service;
        }

        public Task<CategoryDto> HandleAsync(ToggleFeaturedCategoryCommand command, CancellationToken cancellationToken) =>
            _service.ToggleFeaturedAsync(command.Id, cancellationToken);
    }

    internal sealed class DeleteCategoryHandler : ICommandHandler<DeleteCategoryCommand, Unit>
    {
        private readonly ICategoryService _service;

        public DeleteCategoryHandler(ICategoryService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DeleteCategoryCommand command, CancellationToken cancellationToken)
        {
            await _service.DeleteAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }
}
