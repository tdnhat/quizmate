using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuizReviews.Responses;

namespace QuizMate.Application.Quizzes.Queries.QuizReviews
{
    public record GetQuizReviewsQuery(int QuizId, PagingRequest Request) : IQuery<PagingResult<QuizReviewResponse>>;

    internal sealed class GetQuizReviewsQueryHandler(QuizReviewQueryService service)
        : IQueryHandler<GetQuizReviewsQuery, PagingResult<QuizReviewResponse>>
    {
        public Task<PagingResult<QuizReviewResponse>> HandleAsync(GetQuizReviewsQuery query, CancellationToken cancellationToken) =>
            service.ListAsync(query.QuizId, query.Request, cancellationToken);
    }

    public record GetQuizReviewByIdQuery(int QuizId, int ReviewId) : IQuery<QuizReviewResponse>;

    internal sealed class GetQuizReviewByIdQueryHandler(QuizReviewQueryService service)
        : IQueryHandler<GetQuizReviewByIdQuery, QuizReviewResponse>
    {
        public Task<QuizReviewResponse> HandleAsync(GetQuizReviewByIdQuery query, CancellationToken cancellationToken) =>
            service.GetByIdAsync(query.QuizId, query.ReviewId, cancellationToken);
    }

    public record GetQuizReviewSummaryQuery(int QuizId) : IQuery<GetQuizReviewSummaryResponse>;

    internal sealed class GetQuizReviewSummaryQueryHandler(QuizReviewQueryService service)
        : IQueryHandler<GetQuizReviewSummaryQuery, GetQuizReviewSummaryResponse>
    {
        public Task<GetQuizReviewSummaryResponse> HandleAsync(GetQuizReviewSummaryQuery query, CancellationToken cancellationToken) =>
            service.GetSummaryAsync(query.QuizId, cancellationToken);
    }
}
