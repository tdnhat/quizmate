using QuizMate.Contracts.Quiz;

namespace QuizMate.Application.Interfaces
{
    public interface IQuizAiService
    {
        /// <summary>
        /// Generates a quiz using the AI service
        /// </summary>
        /// <param name="request">The AI quiz generation request parameters</param>
        /// <returns>An unsaved quiz draft with AI-generated questions</returns>
        Task<GeneratedQuizDraftResponse> GenerateQuizAsync(GenerateAiQuizRequestDto request, CancellationToken cancellationToken = default);
    }
}