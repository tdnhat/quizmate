using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.SavedQuizzes.Responses;

namespace QuizMate.Application.Quizzes.Commands.SavedQuizzes
{
    /// <summary>Saves the quiz for the current user, or unsaves it.</summary>
    public record ToggleSavedQuizCommand(int QuizId) : ICommand<SavedQuizStatusResponse>;

    internal sealed class ToggleSavedQuizCommandHandler
        : ICommandHandler<ToggleSavedQuizCommand, SavedQuizStatusResponse>
    {
        private readonly ISavedQuizCommandService _service;

        public ToggleSavedQuizCommandHandler(ISavedQuizCommandService service)
        {
            _service = service;
        }

        public Task<SavedQuizStatusResponse> HandleAsync(ToggleSavedQuizCommand command, CancellationToken cancellationToken) =>
            _service.ToggleAsync(command.QuizId, cancellationToken);
    }
}
