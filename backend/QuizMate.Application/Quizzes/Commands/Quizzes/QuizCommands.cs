using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    public record CreateQuizCommand(CreateQuizRequest Request) : ICommand<int>;

    internal sealed class CreateQuizCommandHandler
        : ICommandHandler<CreateQuizCommand, int>
    {
        private readonly IQuizCommandService _quizCommandService;

        public CreateQuizCommandHandler(IQuizCommandService quizCommandService)
        {
            _quizCommandService = quizCommandService;
        }

        public Task<int> HandleAsync(CreateQuizCommand command, CancellationToken cancellationToken) =>
            _quizCommandService.CreateAsync(command.Request, cancellationToken);
    }

    public record UpdateQuizCommand(int Id, UpdateQuizRequest Request) : ICommand<int>;

    internal sealed class UpdateQuizCommandHandler
        : ICommandHandler<UpdateQuizCommand, int>
    {
        private readonly IQuizCommandService _quizCommandService;

        public UpdateQuizCommandHandler(IQuizCommandService quizCommandService)
        {
            _quizCommandService = quizCommandService;
        }

        public Task<int> HandleAsync(UpdateQuizCommand command, CancellationToken cancellationToken) =>
            _quizCommandService.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    public record SaveQuizDraftCommand(int? QuizId, SaveQuizDraftRequest Request) : ICommand<SaveQuizDraftResponse>;

    internal sealed class SaveQuizDraftCommandHandler
        : ICommandHandler<SaveQuizDraftCommand, SaveQuizDraftResponse>
    {
        private readonly IQuizCommandService _quizCommandService;

        public SaveQuizDraftCommandHandler(IQuizCommandService quizCommandService)
        {
            _quizCommandService = quizCommandService;
        }

        public Task<SaveQuizDraftResponse> HandleAsync(SaveQuizDraftCommand command, CancellationToken cancellationToken) =>
            _quizCommandService.SaveDraftAsync(command.QuizId, command.Request, cancellationToken);
    }

    public record DiscardQuizDraftCommand(int Id, uint ExpectedDraftVersion) : ICommand<int>;

    internal sealed class DiscardQuizDraftCommandHandler : ICommandHandler<DiscardQuizDraftCommand, int>
    {
        private readonly IQuizCommandService _quizCommandService;

        public DiscardQuizDraftCommandHandler(IQuizCommandService quizCommandService)
        {
            _quizCommandService = quizCommandService;
        }

        public Task<int> HandleAsync(DiscardQuizDraftCommand command, CancellationToken cancellationToken) =>
            _quizCommandService.DiscardDraftAsync(command.Id, command.ExpectedDraftVersion, cancellationToken);
    }

    public record ArchiveQuizCommand(int Id, uint? ExpectedDraftVersion = null) : ICommand<int>;

    internal sealed class ArchiveQuizCommandHandler
        : ICommandHandler<ArchiveQuizCommand, int>
    {
        private readonly IQuizCommandService _quizCommandService;

        public ArchiveQuizCommandHandler(IQuizCommandService quizCommandService)
        {
            _quizCommandService = quizCommandService;
        }

        public Task<int> HandleAsync(ArchiveQuizCommand command, CancellationToken cancellationToken) =>
            _quizCommandService.ArchiveAsync(command.Id, command.ExpectedDraftVersion, cancellationToken);
    }

    public record ReactivateQuizCommand(int Id) : ICommand<int>;

    internal sealed class ReactivateQuizCommandHandler : ICommandHandler<ReactivateQuizCommand, int>
    {
        private readonly IQuizCommandService _quizCommandService;

        public ReactivateQuizCommandHandler(IQuizCommandService quizCommandService)
        {
            _quizCommandService = quizCommandService;
        }

        public Task<int> HandleAsync(ReactivateQuizCommand command, CancellationToken cancellationToken) =>
            _quizCommandService.ReactivateAsync(command.Id, cancellationToken);
    }

    public record UpdateQuizVisibilityCommand(int Id, bool IsPublic) : ICommand<int>;

    internal sealed class UpdateQuizVisibilityCommandHandler
        : ICommandHandler<UpdateQuizVisibilityCommand, int>
    {
        private readonly IQuizCommandService _quizCommandService;

        public UpdateQuizVisibilityCommandHandler(IQuizCommandService quizCommandService)
        {
            _quizCommandService = quizCommandService;
        }

        public Task<int> HandleAsync(UpdateQuizVisibilityCommand command, CancellationToken cancellationToken) =>
            _quizCommandService.SetVisibilityAsync(command.Id, command.IsPublic, cancellationToken);
    }

    public record DuplicateQuizCommand(int Id) : ICommand<int>;

    internal sealed class DuplicateQuizCommandHandler
        : ICommandHandler<DuplicateQuizCommand, int>
    {
        private readonly IQuizCommandService _quizCommandService;

        public DuplicateQuizCommandHandler(IQuizCommandService quizCommandService)
        {
            _quizCommandService = quizCommandService;
        }

        public Task<int> HandleAsync(DuplicateQuizCommand command, CancellationToken cancellationToken) =>
            _quizCommandService.DuplicateAsync(command.Id, cancellationToken);
    }

    public record DeleteQuizCommand(int Id) : ICommand;

    internal sealed class DeleteQuizCommandHandler
        : ICommandHandler<DeleteQuizCommand, Unit>
    {
        private readonly IQuizCommandService _quizCommandService;

        public DeleteQuizCommandHandler(IQuizCommandService quizCommandService)
        {
            _quizCommandService = quizCommandService;
        }

        public async Task<Unit> HandleAsync(DeleteQuizCommand command, CancellationToken cancellationToken)
        {
            await _quizCommandService.DeleteAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }
}
