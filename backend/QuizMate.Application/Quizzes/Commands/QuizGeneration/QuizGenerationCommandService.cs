using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.QuizGeneration.Requests;
using QuizMate.Contracts.QuizGeneration.Responses;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Quizzes.Commands.QuizGeneration
{
    /// <summary>Every request consumes a generation permit, including failed AI calls.</summary>
    internal sealed class QuizGenerationCommandService : IQuizGenerationCommandService
    {
        private readonly IQuizAiService _quizAiService;
        private readonly ICurrentUser _currentUser;
        private readonly IRateLimitService _rateLimitService;

        public QuizGenerationCommandService(IQuizAiService quizAiService
            , ICurrentUser currentUser
            , IRateLimitService rateLimitService)
        {
            _quizAiService = quizAiService;
            _currentUser = currentUser;
            _rateLimitService = rateLimitService;
        }

        public async Task<GeneratedQuizDraftResponse> GenerateAsync(GenerateQuizRequest request, CancellationToken cancellationToken)
        {
            await _rateLimitService.HitAsync(RateLimitPolicy.QuizGeneration, _currentUser.Id.ToString(), cancellationToken);
            return await _quizAiService.GenerateQuizAsync(request, cancellationToken);
        }
    }
}
