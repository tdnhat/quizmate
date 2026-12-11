using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizGeneration.Requests;
using QuizMate.Contracts.QuizGeneration.Responses;

namespace QuizMate.Application.Quizzes.Commands.QuizGeneration
{
    public record GenerateQuizCommand(GenerateQuizRequest Request) : ICommand<GeneratedQuizDraftResponse>;

    internal sealed class GenerateQuizCommandHandler
        : ICommandHandler<GenerateQuizCommand, GeneratedQuizDraftResponse>
    {
        private readonly IQuizGenerationCommandService _quizGenerationCommandService;

        public GenerateQuizCommandHandler(IQuizGenerationCommandService quizGenerationCommandService)
        {
            _quizGenerationCommandService = quizGenerationCommandService;
        }

        public Task<GeneratedQuizDraftResponse> HandleAsync(GenerateQuizCommand command, CancellationToken cancellationToken) =>
            _quizGenerationCommandService.GenerateAsync(command.Request, cancellationToken);
    }
}
