using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Queries.Quizzes
{
    internal interface IQuizQueryService : IFeatureService
    {
        Task<PagingResult<QuizSummaryResponse>> ListAsync(ListQuizzesRequest query, CancellationToken cancellationToken);

        Task<PagingResult<QuizSummaryResponse>> ListMineAsync(ListQuizzesRequest query, CancellationToken cancellationToken);

        Task<PagingResult<QuizSummaryResponse>> ListManageAsync(ListQuizzesRequest query, CancellationToken cancellationToken);

        Task<PagingResult<QuizSummaryResponse>> ListByCategoryAsync(string categorySlug, ListQuizzesRequest query, CancellationToken cancellationToken);

        Task<TakeQuizResponse> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<TakeQuizResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken);

        Task<QuizResponse> GetForEditAsync(int id, CancellationToken cancellationToken);

        Task<QuizPublishResponse> GetPublishStatusAsync(int id, int trackingId, CancellationToken cancellationToken);
    }
}
