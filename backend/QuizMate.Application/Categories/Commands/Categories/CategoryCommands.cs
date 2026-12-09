using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Categories.Requests;
using QuizMate.Contracts.Categories.Responses;

namespace QuizMate.Application.Categories.Commands.Categories
{
    public record CreateCategoryCommand(CreateCategoryRequest Request) : ICommand<CategoryResponse>;

    internal sealed class CreateCategoryCommandHandler
        : ICommandHandler<CreateCategoryCommand, CategoryResponse>
    {
        private readonly ICategoryCommandService _service;

        public CreateCategoryCommandHandler(ICategoryCommandService service)
        {
            _service = service;
        }

        public Task<CategoryResponse> HandleAsync(CreateCategoryCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.Request, cancellationToken);
    }

    public record UpdateCategoryCommand(int Id, UpdateCategoryRequest Request) : ICommand<CategoryResponse>;

    internal sealed class UpdateCategoryCommandHandler
        : ICommandHandler<UpdateCategoryCommand, CategoryResponse>
    {
        private readonly ICategoryCommandService _service;

        public UpdateCategoryCommandHandler(ICategoryCommandService service)
        {
            _service = service;
        }

        public Task<CategoryResponse> HandleAsync(UpdateCategoryCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    public record ToggleFeaturedCategoryCommand(int Id) : ICommand<CategoryResponse>;

    internal sealed class ToggleFeaturedCategoryCommandHandler
        : ICommandHandler<ToggleFeaturedCategoryCommand, CategoryResponse>
    {
        private readonly ICategoryCommandService _service;

        public ToggleFeaturedCategoryCommandHandler(ICategoryCommandService service)
        {
            _service = service;
        }

        public Task<CategoryResponse> HandleAsync(ToggleFeaturedCategoryCommand command, CancellationToken cancellationToken) =>
            _service.ToggleFeaturedAsync(command.Id, cancellationToken);
    }

    public record DeleteCategoryCommand(int Id) : ICommand;

    internal sealed class DeleteCategoryCommandHandler
        : ICommandHandler<DeleteCategoryCommand, Unit>
    {
        private readonly ICategoryCommandService _service;

        public DeleteCategoryCommandHandler(ICategoryCommandService service)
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
