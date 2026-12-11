using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.SavedQuizzes.Responses;

namespace QuizMate.Application.Quizzes.Commands.SavedQuizzes
{
    public record ToggleSavedQuizCommand(int QuizId) : ICommand<SavedQuizStatusResponse>;

    internal sealed class ToggleSavedQuizCommandHandler
        : ICommandHandler<ToggleSavedQuizCommand, SavedQuizStatusResponse>
    {
        private readonly ISavedQuizCommandService _savedQuizCommandService;

        public ToggleSavedQuizCommandHandler(ISavedQuizCommandService savedQuizCommandService)
        {
            _savedQuizCommandService = savedQuizCommandService;
        }

        public Task<SavedQuizStatusResponse> HandleAsync(ToggleSavedQuizCommand command, CancellationToken cancellationToken) =>
            _savedQuizCommandService.ToggleAsync(command.QuizId, cancellationToken);
    }
}
