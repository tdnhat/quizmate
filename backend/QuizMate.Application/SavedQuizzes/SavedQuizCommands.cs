using QuizMate.Application.Abstractions.Messaging;

namespace QuizMate.Application.SavedQuizzes
{
    /// <summary>Saves the quiz for the current user, or unsaves it. Returns whether it is saved now.</summary>
    public record ToggleSavedQuizCommand(string QuizId) : ICommand<bool>;

    internal sealed class ToggleSavedQuizHandler(SavedQuizService service) : ICommandHandler<ToggleSavedQuizCommand, bool>
    {
        public Task<bool> HandleAsync(ToggleSavedQuizCommand command, CancellationToken cancellationToken) =>
            service.ToggleAsync(command.QuizId, cancellationToken);
    }
}
