using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quiz;

namespace QuizMate.Application.Quizzes
{
    internal interface IQuizService : IFeatureService
    {
        Task<PagingResult<QuizSummaryDto>> ListAsync(QuizQueryObject query, CancellationToken cancellationToken);

        Task<PagingResult<QuizSummaryDto>> ListMineAsync(QuizQueryObject query, CancellationToken cancellationToken);

        Task<PagingResult<QuizSummaryDto>> ListByCategoryAsync(string categorySlug, QuizQueryObject query, CancellationToken cancellationToken);

        Task<TakeQuizResponse> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<TakeQuizResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken);

        Task<QuizDto> CreateAsync(CreateQuizRequestDto request, CancellationToken cancellationToken);

        Task<QuizDto> UpdateAsync(int id, UpdateQuizRequestDto request, CancellationToken cancellationToken);

        Task DeleteAsync(int id, CancellationToken cancellationToken);

        Task<ThumbnailResponseDto> UploadImageAsync(FileUpload? file, CancellationToken cancellationToken);

        Task DestroyImageAsync(string publicId, CancellationToken cancellationToken);

        Task<GeneratedQuizDraftResponse> GenerateAsync(GenerateAiQuizRequestDto request, CancellationToken cancellationToken);
    }
}
