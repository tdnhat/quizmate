using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quiz;

namespace QuizMate.Application.Quizzes
{
    internal interface IQuizService : IFeatureService
    {
        Task<PagingResult<QuizSummaryResponse>> ListAsync(QuizQueryObject query, CancellationToken cancellationToken);

        Task<PagingResult<QuizSummaryResponse>> ListMineAsync(QuizQueryObject query, CancellationToken cancellationToken);

        Task<PagingResult<QuizSummaryResponse>> ListByCategoryAsync(string categorySlug, QuizQueryObject query, CancellationToken cancellationToken);

        Task<TakeQuizResponse> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<TakeQuizResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken);

        Task<QuizResponse> CreateAsync(CreateQuizRequestDto request, CancellationToken cancellationToken);

        Task<QuizResponse> UpdateAsync(int id, UpdateQuizRequestDto request, CancellationToken cancellationToken);

        Task DeleteAsync(int id, CancellationToken cancellationToken);

        Task<ThumbnailResponse> UploadImageAsync(FileUpload? file, CancellationToken cancellationToken);

        Task DestroyImageAsync(string publicId, CancellationToken cancellationToken);

        Task<GeneratedQuizDraftResponse> GenerateAsync(GenerateAiQuizRequestDto request, CancellationToken cancellationToken);
    }
}
