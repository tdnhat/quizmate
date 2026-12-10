using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    public record CreateQuizCommand(CreateQuizRequest Request) : ICommand<int>;

    internal sealed class CreateQuizCommandHandler
        : ICommandHandler<CreateQuizCommand, int>
    {
        private readonly IQuizCommandService _service;

        public CreateQuizCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(CreateQuizCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.Request, cancellationToken);
    }

    public record UpdateQuizCommand(int Id, UpdateQuizRequest Request) : ICommand<int>;

    internal sealed class UpdateQuizCommandHandler
        : ICommandHandler<UpdateQuizCommand, int>
    {
        private readonly IQuizCommandService _service;

        public UpdateQuizCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(UpdateQuizCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    public record SaveQuizDraftCommand(int? QuizId, SaveQuizDraftRequest Request) : ICommand<SaveQuizDraftResponse>;

    internal sealed class SaveQuizDraftCommandHandler
        : ICommandHandler<SaveQuizDraftCommand, SaveQuizDraftResponse>
    {
        private readonly IQuizCommandService _service;

        public SaveQuizDraftCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<SaveQuizDraftResponse> HandleAsync(SaveQuizDraftCommand command, CancellationToken cancellationToken) =>
            _service.SaveDraftAsync(command.QuizId, command.Request, cancellationToken);
    }

    public record PublishQuizCommand(int Id, uint? ExpectedDraftVersion) : ICommand<QuizPublishResponse>;

    internal sealed class PublishQuizCommandHandler
        : ICommandHandler<PublishQuizCommand, QuizPublishResponse>
    {
        private readonly IQuizCommandService _service;

        public PublishQuizCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<QuizPublishResponse> HandleAsync(PublishQuizCommand command, CancellationToken cancellationToken) =>
            _service.PublishAsync(command.Id, command.ExpectedDraftVersion, cancellationToken);
    }

    public record ArchiveQuizCommand(int Id) : ICommand<int>;

    internal sealed class ArchiveQuizCommandHandler
        : ICommandHandler<ArchiveQuizCommand, int>
    {
        private readonly IQuizCommandService _service;

        public ArchiveQuizCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(ArchiveQuizCommand command, CancellationToken cancellationToken) =>
            _service.ArchiveAsync(command.Id, cancellationToken);
    }

    public record ReactivateQuizCommand(int Id) : ICommand<int>;

    internal sealed class ReactivateQuizCommandHandler : ICommandHandler<ReactivateQuizCommand, int>
    {
        private readonly IQuizCommandService _service;

        public ReactivateQuizCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(ReactivateQuizCommand command, CancellationToken cancellationToken) =>
            _service.ReactivateAsync(command.Id, cancellationToken);
    }

    public record UpdateQuizVisibilityCommand(int Id, bool IsPublic) : ICommand<int>;

    internal sealed class UpdateQuizVisibilityCommandHandler
        : ICommandHandler<UpdateQuizVisibilityCommand, int>
    {
        private readonly IQuizCommandService _service;

        public UpdateQuizVisibilityCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(UpdateQuizVisibilityCommand command, CancellationToken cancellationToken) =>
            _service.SetVisibilityAsync(command.Id, command.IsPublic, cancellationToken);
    }

    public record DuplicateQuizCommand(int Id) : ICommand<int>;

    internal sealed class DuplicateQuizCommandHandler
        : ICommandHandler<DuplicateQuizCommand, int>
    {
        private readonly IQuizCommandService _service;

        public DuplicateQuizCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(DuplicateQuizCommand command, CancellationToken cancellationToken) =>
            _service.DuplicateAsync(command.Id, cancellationToken);
    }

    public record DeleteQuizCommand(int Id) : ICommand;

    internal sealed class DeleteQuizCommandHandler
        : ICommandHandler<DeleteQuizCommand, Unit>
    {
        private readonly IQuizCommandService _service;

        public DeleteQuizCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DeleteQuizCommand command, CancellationToken cancellationToken)
        {
            await _service.DeleteAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }
}
