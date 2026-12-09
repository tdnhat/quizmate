using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuizReviews.Responses;

namespace QuizMate.Application.Quizzes.Queries.QuizReviews
{
    public record GetQuizReviewsQuery(int QuizId, PagingRequest Request) : IQuery<PagingResult<QuizReviewResponse>>;

    internal sealed class GetQuizReviewsQueryHandler
        : IQueryHandler<GetQuizReviewsQuery, PagingResult<QuizReviewResponse>>
    {
        private readonly IQuizReviewQueryService _service;

        public GetQuizReviewsQueryHandler(IQuizReviewQueryService service)
        {
            _service = service;
        }

        public Task<PagingResult<QuizReviewResponse>> HandleAsync(GetQuizReviewsQuery query, CancellationToken cancellationToken) =>
            _service.ListAsync(query.QuizId, query.Request, cancellationToken);
    }

    public record GetQuizReviewByIdQuery(int QuizId, int ReviewId) : IQuery<QuizReviewResponse>;

    internal sealed class GetQuizReviewByIdQueryHandler
        : IQueryHandler<GetQuizReviewByIdQuery, QuizReviewResponse>
    {
        private readonly IQuizReviewQueryService _service;

        public GetQuizReviewByIdQueryHandler(IQuizReviewQueryService service)
        {
            _service = service;
        }

        public Task<QuizReviewResponse> HandleAsync(GetQuizReviewByIdQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.QuizId, query.ReviewId, cancellationToken);
    }

    public record GetQuizReviewSummaryQuery(int QuizId) : IQuery<GetQuizReviewSummaryResponse>;

    internal sealed class GetQuizReviewSummaryQueryHandler
        : IQueryHandler<GetQuizReviewSummaryQuery, GetQuizReviewSummaryResponse>
    {
        private readonly IQuizReviewQueryService _service;

        public GetQuizReviewSummaryQueryHandler(IQuizReviewQueryService service)
        {
            _service = service;
        }

        public Task<GetQuizReviewSummaryResponse> HandleAsync(GetQuizReviewSummaryQuery query, CancellationToken cancellationToken) =>
            _service.GetSummaryAsync(query.QuizId, cancellationToken);
    }
}
