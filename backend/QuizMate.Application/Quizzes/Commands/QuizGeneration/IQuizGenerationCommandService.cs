using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizGeneration.Requests;
using QuizMate.Contracts.QuizGeneration.Responses;

namespace QuizMate.Application.Quizzes.Commands.QuizGeneration
{
    internal interface IQuizGenerationCommandService : IFeatureService
    {
        Task<GeneratedQuizDraftResponse> GenerateAsync(GenerateQuizRequest request, CancellationToken cancellationToken);
    }
}
