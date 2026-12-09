using QuizMate.Application.Interfaces;
using QuizMate.Contracts.QuizGeneration.Requests;
using QuizMate.Contracts.QuizGeneration.Responses;

namespace QuizMate.Application.Quizzes.Commands.QuizGeneration
{
    /// <summary>Drafts quizzes with the AI service. Nothing is saved.</summary>
    internal sealed class QuizGenerationCommandService : IQuizGenerationCommandService
    {
        private readonly IQuizAiService _quizAiService;

        public QuizGenerationCommandService(IQuizAiService quizAiService)
        {
            _quizAiService = quizAiService;
        }

        public Task<GeneratedQuizDraftResponse> GenerateAsync(GenerateQuizRequest request, CancellationToken cancellationToken) =>
            _quizAiService.GenerateQuizAsync(request, cancellationToken);
    }
}
