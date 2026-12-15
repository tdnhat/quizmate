using QuizMate.Application.Abstractions.Messaging;

namespace QuizMate.Application.Quizzes.Commands.QuizLifecycle
{
    public record ArchiveQuizCommand(int Id, uint? ExpectedDraftVersion = null) : ICommand<int>;

    internal sealed class ArchiveQuizCommandHandler
        : ICommandHandler<ArchiveQuizCommand, int>
    {
        private readonly IQuizLifecycleCommandService _quizLifecycleCommandService;

        public ArchiveQuizCommandHandler(IQuizLifecycleCommandService quizLifecycleCommandService)
        {
            _quizLifecycleCommandService = quizLifecycleCommandService;
        }

        public Task<int> HandleAsync(ArchiveQuizCommand command, CancellationToken cancellationToken) =>
            _quizLifecycleCommandService.ArchiveAsync(command.Id, command.ExpectedDraftVersion, cancellationToken);
    }

    public record ReactivateQuizCommand(int Id) : ICommand<int>;

    internal sealed class ReactivateQuizCommandHandler : ICommandHandler<ReactivateQuizCommand, int>
    {
        private readonly IQuizLifecycleCommandService _quizLifecycleCommandService;

        public ReactivateQuizCommandHandler(IQuizLifecycleCommandService quizLifecycleCommandService)
        {
            _quizLifecycleCommandService = quizLifecycleCommandService;
        }

        public Task<int> HandleAsync(ReactivateQuizCommand command, CancellationToken cancellationToken) =>
            _quizLifecycleCommandService.ReactivateAsync(command.Id, cancellationToken);
    }

    public record UpdateQuizVisibilityCommand(int Id, bool IsPublic) : ICommand<int>;

    internal sealed class UpdateQuizVisibilityCommandHandler
        : ICommandHandler<UpdateQuizVisibilityCommand, int>
    {
        private readonly IQuizLifecycleCommandService _quizLifecycleCommandService;

        public UpdateQuizVisibilityCommandHandler(IQuizLifecycleCommandService quizLifecycleCommandService)
        {
            _quizLifecycleCommandService = quizLifecycleCommandService;
        }

        public Task<int> HandleAsync(UpdateQuizVisibilityCommand command, CancellationToken cancellationToken) =>
            _quizLifecycleCommandService.SetVisibilityAsync(command.Id, command.IsPublic, cancellationToken);
    }
}
