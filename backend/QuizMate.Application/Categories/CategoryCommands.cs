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
        private readonly CategoryService _service;

        public CreateCategoryHandler(CategoryService service)
        {
            _service = service;
        }

        public Task<CategoryDto> HandleAsync(CreateCategoryCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.Request, cancellationToken);
    }

    internal sealed class UpdateCategoryHandler : ICommandHandler<UpdateCategoryCommand, CategoryDto>
    {
        private readonly CategoryService _service;

        public UpdateCategoryHandler(CategoryService service)
        {
            _service = service;
        }

        public Task<CategoryDto> HandleAsync(UpdateCategoryCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    internal sealed class ToggleFeaturedCategoryHandler : ICommandHandler<ToggleFeaturedCategoryCommand, CategoryDto>
    {
        private readonly CategoryService _service;

        public ToggleFeaturedCategoryHandler(CategoryService service)
        {
            _service = service;
        }

        public Task<CategoryDto> HandleAsync(ToggleFeaturedCategoryCommand command, CancellationToken cancellationToken) =>
            _service.ToggleFeaturedAsync(command.Id, cancellationToken);
    }

    internal sealed class DeleteCategoryHandler : ICommandHandler<DeleteCategoryCommand, Unit>
    {
        private readonly CategoryService _service;

        public DeleteCategoryHandler(CategoryService service)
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
