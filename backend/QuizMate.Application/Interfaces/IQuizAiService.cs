using QuizMate.Contracts.QuizGeneration.Requests;
using QuizMate.Contracts.QuizGeneration.Responses;


namespace QuizMate.Application.Interfaces
{
    public interface IQuizAiService
    {
        /// <summary>Returns an unsaved draft.</summary>
        Task<GeneratedQuizDraftResponse> GenerateQuizAsync(GenerateQuizRequest request, CancellationToken cancellationToken = default);
    }
}
