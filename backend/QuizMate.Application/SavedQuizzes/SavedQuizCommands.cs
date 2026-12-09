using QuizMate.Application.Abstractions.Messaging;

namespace QuizMate.Application.SavedQuizzes
{
    /// <summary>Saves the quiz for the current user, or unsaves it. Returns whether it is saved now.</summary>
    public record ToggleSavedQuizCommand(int QuizId) : ICommand<bool>;

    internal sealed class ToggleSavedQuizHandler : ICommandHandler<ToggleSavedQuizCommand, bool>
    {
        private readonly ISavedQuizService _service;

        public ToggleSavedQuizHandler(ISavedQuizService service)
        {
            _service = service;
        }

        public Task<bool> HandleAsync(ToggleSavedQuizCommand command, CancellationToken cancellationToken) =>
            _service.ToggleAsync(command.QuizId, cancellationToken);
    }
}
