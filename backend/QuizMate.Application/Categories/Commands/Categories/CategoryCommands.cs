using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Categories.Requests;
using QuizMate.Contracts.Categories.Responses;

namespace QuizMate.Application.Categories.Commands.Categories
{
    public record CreateCategoryCommand(CreateCategoryRequest Request) : ICommand<int>;

    internal sealed class CreateCategoryCommandHandler
        : ICommandHandler<CreateCategoryCommand, int>
    {
        private readonly ICategoryCommandService _service;

        public CreateCategoryCommandHandler(ICategoryCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(CreateCategoryCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.Request, cancellationToken);
    }

    public record UpdateCategoryCommand(int Id, UpdateCategoryRequest Request) : ICommand<int>;

    internal sealed class UpdateCategoryCommandHandler
        : ICommandHandler<UpdateCategoryCommand, int>
    {
        private readonly ICategoryCommandService _service;

        public UpdateCategoryCommandHandler(ICategoryCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(UpdateCategoryCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    public record ToggleFeaturedCategoryCommand(int Id) : ICommand<int>;

    internal sealed class ToggleFeaturedCategoryCommandHandler
        : ICommandHandler<ToggleFeaturedCategoryCommand, int>
    {
        private readonly ICategoryCommandService _service;

        public ToggleFeaturedCategoryCommandHandler(ICategoryCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(ToggleFeaturedCategoryCommand command, CancellationToken cancellationToken) =>
            _service.ToggleFeaturedAsync(command.Id, cancellationToken);
    }

    public record ToggleActiveCategoryCommand(int Id) : ICommand<ToggleActiveCategoryResponse>;

    internal sealed class ToggleActiveCategoryCommandHandler
        : ICommandHandler<ToggleActiveCategoryCommand, ToggleActiveCategoryResponse>
    {
        private readonly ICategoryCommandService _service;

        public ToggleActiveCategoryCommandHandler(ICategoryCommandService service)
        {
            _service = service;
        }

        public Task<ToggleActiveCategoryResponse> HandleAsync(ToggleActiveCategoryCommand command, CancellationToken cancellationToken) =>
            _service.ToggleActiveAsync(command.Id, cancellationToken);
    }

    public record ReorderCategoriesCommand(ReorderCategoriesRequest Request) : ICommand;

    internal sealed class ReorderCategoriesCommandHandler
        : ICommandHandler<ReorderCategoriesCommand, Unit>
    {
        private readonly ICategoryCommandService _service;

        public ReorderCategoriesCommandHandler(ICategoryCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(ReorderCategoriesCommand command, CancellationToken cancellationToken)
        {
            await _service.ReorderAsync(command.Request, cancellationToken);
            return Unit.Value;
        }
    }

    public record DeleteCategoryCommand(int Id, int? ReassignToCategoryId = null) : ICommand;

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
            await _service.DeleteAsync(command.Id, command.ReassignToCategoryId, cancellationToken);
            return Unit.Value;
        }
    }
}
