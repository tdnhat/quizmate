using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Category;

namespace QuizMate.Application.Categories
{
    public record CreateCategoryCommand(CreateCategoryRequestDto Request) : ICommand<CategoryDto>;

    public record UpdateCategoryCommand(string Id, UpdateCategoryRequestDto Request) : ICommand<CategoryDto>;

    public record ToggleFeaturedCategoryCommand(string Id) : ICommand<CategoryDto>;

    public record DeleteCategoryCommand(string Id) : ICommand;

    internal sealed class CreateCategoryHandler(CategoryService service) : ICommandHandler<CreateCategoryCommand, CategoryDto>
    {
        public Task<CategoryDto> HandleAsync(CreateCategoryCommand command, CancellationToken cancellationToken) =>
            service.CreateAsync(command.Request, cancellationToken);
    }

    internal sealed class UpdateCategoryHandler(CategoryService service) : ICommandHandler<UpdateCategoryCommand, CategoryDto>
    {
        public Task<CategoryDto> HandleAsync(UpdateCategoryCommand command, CancellationToken cancellationToken) =>
            service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    internal sealed class ToggleFeaturedCategoryHandler(CategoryService service) : ICommandHandler<ToggleFeaturedCategoryCommand, CategoryDto>
    {
        public Task<CategoryDto> HandleAsync(ToggleFeaturedCategoryCommand command, CancellationToken cancellationToken) =>
            service.ToggleFeaturedAsync(command.Id, cancellationToken);
    }

    internal sealed class DeleteCategoryHandler(CategoryService service) : ICommandHandler<DeleteCategoryCommand, Unit>
    {
        public async Task<Unit> HandleAsync(DeleteCategoryCommand command, CancellationToken cancellationToken)
        {
            await service.DeleteAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }
}
