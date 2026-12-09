using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizGeneration.Requests;
using QuizMate.Contracts.QuizGeneration.Responses;

namespace QuizMate.Application.Quizzes.Commands.QuizGeneration
{
    /// <summary>Generates a draft quiz with the AI service without saving it.</summary>
    public record GenerateQuizCommand(GenerateQuizRequest Request) : ICommand<GeneratedQuizDraftResponse>;

    internal sealed class GenerateQuizCommandHandler
        : ICommandHandler<GenerateQuizCommand, GeneratedQuizDraftResponse>
    {
        private readonly IQuizGenerationCommandService _service;

        public GenerateQuizCommandHandler(IQuizGenerationCommandService service)
        {
            _service = service;
        }

        public Task<GeneratedQuizDraftResponse> HandleAsync(GenerateQuizCommand command, CancellationToken cancellationToken) =>
            _service.GenerateAsync(command.Request, cancellationToken);
    }
}
