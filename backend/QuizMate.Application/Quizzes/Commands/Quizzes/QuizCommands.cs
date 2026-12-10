using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    public record CreateQuizCommand(CreateQuizRequest Request) : ICommand<QuizResponse>;

    internal sealed class CreateQuizCommandHandler
        : ICommandHandler<CreateQuizCommand, QuizResponse>
    {
        private readonly IQuizCommandService _service;

        public CreateQuizCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<QuizResponse> HandleAsync(CreateQuizCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.Request, cancellationToken);
    }

    public record UpdateQuizCommand(int Id, UpdateQuizRequest Request) : ICommand<QuizResponse>;

    internal sealed class UpdateQuizCommandHandler
        : ICommandHandler<UpdateQuizCommand, QuizResponse>
    {
        private readonly IQuizCommandService _service;

        public UpdateQuizCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<QuizResponse> HandleAsync(UpdateQuizCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    public record SaveQuizDraftCommand(int? QuizId, SaveQuizDraftRequest Request) : ICommand<QuizResponse>;

    internal sealed class SaveQuizDraftCommandHandler
        : ICommandHandler<SaveQuizDraftCommand, QuizResponse>
    {
        private readonly IQuizCommandService _service;

        public SaveQuizDraftCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<QuizResponse> HandleAsync(SaveQuizDraftCommand command, CancellationToken cancellationToken) =>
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

    public record ArchiveQuizCommand(int Id) : ICommand<QuizResponse>;

    internal sealed class ArchiveQuizCommandHandler
        : ICommandHandler<ArchiveQuizCommand, QuizResponse>
    {
        private readonly IQuizCommandService _service;

        public ArchiveQuizCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<QuizResponse> HandleAsync(ArchiveQuizCommand command, CancellationToken cancellationToken) =>
            _service.ArchiveAsync(command.Id, cancellationToken);
    }

    public record ReactivateQuizCommand(int Id) : ICommand<QuizResponse>;

    internal sealed class ReactivateQuizCommandHandler : ICommandHandler<ReactivateQuizCommand, QuizResponse>
    {
        private readonly IQuizCommandService _service;

        public ReactivateQuizCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<QuizResponse> HandleAsync(ReactivateQuizCommand command, CancellationToken cancellationToken) =>
            _service.ReactivateAsync(command.Id, cancellationToken);
    }

    public record UpdateQuizVisibilityCommand(int Id, bool IsPublic) : ICommand<QuizResponse>;

    internal sealed class UpdateQuizVisibilityCommandHandler
        : ICommandHandler<UpdateQuizVisibilityCommand, QuizResponse>
    {
        private readonly IQuizCommandService _service;

        public UpdateQuizVisibilityCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<QuizResponse> HandleAsync(UpdateQuizVisibilityCommand command, CancellationToken cancellationToken) =>
            _service.SetVisibilityAsync(command.Id, command.IsPublic, cancellationToken);
    }

    public record DuplicateQuizCommand(int Id) : ICommand<QuizResponse>;

    internal sealed class DuplicateQuizCommandHandler
        : ICommandHandler<DuplicateQuizCommand, QuizResponse>
    {
        private readonly IQuizCommandService _service;

        public DuplicateQuizCommandHandler(IQuizCommandService service)
        {
            _service = service;
        }

        public Task<QuizResponse> HandleAsync(DuplicateQuizCommand command, CancellationToken cancellationToken) =>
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
