using QuizMate.Contracts.QuizGeneration.Requests;
using QuizMate.Contracts.QuizGeneration.Responses;


namespace QuizMate.Application.Interfaces
{
    public interface IQuizAiService
    {
        Task<GeneratedQuizDraftResponse> GenerateQuizAsync(GenerateQuizRequest request, CancellationToken cancellationToken = default);
    }
}
