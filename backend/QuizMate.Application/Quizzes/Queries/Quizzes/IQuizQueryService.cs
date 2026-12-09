using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Queries.Quizzes
{
    internal interface IQuizQueryService : IFeatureService
    {
        Task<PagingResult<QuizSummaryResponse>> ListAsync(QuizQueryObject query, CancellationToken cancellationToken);

        Task<PagingResult<QuizSummaryResponse>> ListMineAsync(QuizQueryObject query, CancellationToken cancellationToken);

        Task<PagingResult<QuizSummaryResponse>> ListByCategoryAsync(string categorySlug, QuizQueryObject query, CancellationToken cancellationToken);

        Task<TakeQuizResponse> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<TakeQuizResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken);
    }
}
