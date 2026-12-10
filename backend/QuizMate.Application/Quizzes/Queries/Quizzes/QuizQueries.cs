using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Queries.Quizzes
{
    public record GetQuizzesQuery(ListQuizzesRequest Query) : IQuery<PagingResult<QuizSummaryResponse>>;

    internal sealed class GetQuizzesQueryHandler
        : IQueryHandler<GetQuizzesQuery, PagingResult<QuizSummaryResponse>>
    {
        private readonly IQuizQueryService _service;

        public GetQuizzesQueryHandler(IQuizQueryService service)
        {
            _service = service;
        }

        public Task<PagingResult<QuizSummaryResponse>> HandleAsync(GetQuizzesQuery query, CancellationToken cancellationToken) =>
            _service.ListAsync(query.Query, cancellationToken);
    }

    public record GetMyQuizzesQuery(ListQuizzesRequest Query) : IQuery<PagingResult<QuizSummaryResponse>>;

    internal sealed class GetMyQuizzesQueryHandler
        : IQueryHandler<GetMyQuizzesQuery, PagingResult<QuizSummaryResponse>>
    {
        private readonly IQuizQueryService _service;

        public GetMyQuizzesQueryHandler(IQuizQueryService service)
        {
            _service = service;
        }

        public Task<PagingResult<QuizSummaryResponse>> HandleAsync(GetMyQuizzesQuery query, CancellationToken cancellationToken) =>
            _service.ListMineAsync(query.Query, cancellationToken);
    }

    public record GetManageQuizzesQuery(ListQuizzesRequest Query) : IQuery<PagingResult<QuizSummaryResponse>>;

    internal sealed class GetManageQuizzesQueryHandler
        : IQueryHandler<GetManageQuizzesQuery, PagingResult<QuizSummaryResponse>>
    {
        private readonly IQuizQueryService _service;

        public GetManageQuizzesQueryHandler(IQuizQueryService service)
        {
            _service = service;
        }

        public Task<PagingResult<QuizSummaryResponse>> HandleAsync(GetManageQuizzesQuery query, CancellationToken cancellationToken) =>
            _service.ListManageAsync(query.Query, cancellationToken);
    }

    public record GetQuizzesByCategoryQuery(string CategorySlug, ListQuizzesRequest Query) : IQuery<PagingResult<QuizSummaryResponse>>;

    internal sealed class GetQuizzesByCategoryQueryHandler
        : IQueryHandler<GetQuizzesByCategoryQuery, PagingResult<QuizSummaryResponse>>
    {
        private readonly IQuizQueryService _service;

        public GetQuizzesByCategoryQueryHandler(IQuizQueryService service)
        {
            _service = service;
        }

        public Task<PagingResult<QuizSummaryResponse>> HandleAsync(GetQuizzesByCategoryQuery query, CancellationToken cancellationToken) =>
            _service.ListByCategoryAsync(query.CategorySlug, query.Query, cancellationToken);
    }

    public record GetQuizByIdQuery(int Id) : IQuery<TakeQuizResponse>;

    internal sealed class GetQuizByIdQueryHandler
        : IQueryHandler<GetQuizByIdQuery, TakeQuizResponse>
    {
        private readonly IQuizQueryService _service;

        public GetQuizByIdQueryHandler(IQuizQueryService service)
        {
            _service = service;
        }

        public Task<TakeQuizResponse> HandleAsync(GetQuizByIdQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.Id, cancellationToken);
    }

    public record GetQuizBySlugQuery(string Slug) : IQuery<TakeQuizResponse>;

    internal sealed class GetQuizBySlugQueryHandler
        : IQueryHandler<GetQuizBySlugQuery, TakeQuizResponse>
    {
        private readonly IQuizQueryService _service;

        public GetQuizBySlugQueryHandler(IQuizQueryService service)
        {
            _service = service;
        }

        public Task<TakeQuizResponse> HandleAsync(GetQuizBySlugQuery query, CancellationToken cancellationToken) =>
            _service.GetBySlugAsync(query.Slug, cancellationToken);
    }

    public record GetQuizForEditQuery(int Id) : IQuery<QuizResponse>;

    internal sealed class GetQuizForEditQueryHandler
        : IQueryHandler<GetQuizForEditQuery, QuizResponse>
    {
        private readonly IQuizQueryService _service;

        public GetQuizForEditQueryHandler(IQuizQueryService service)
        {
            _service = service;
        }

        public Task<QuizResponse> HandleAsync(GetQuizForEditQuery query, CancellationToken cancellationToken) =>
            _service.GetForEditAsync(query.Id, cancellationToken);
    }

    public record GetQuizPublishStatusQuery(int Id, int TrackingId) : IQuery<QuizPublishResponse>;

    internal sealed class GetQuizPublishStatusQueryHandler : IQueryHandler<GetQuizPublishStatusQuery, QuizPublishResponse>
    {
        private readonly IQuizQueryService _service;

        public GetQuizPublishStatusQueryHandler(IQuizQueryService service)
        {
            _service = service;
        }

        public Task<QuizPublishResponse> HandleAsync(GetQuizPublishStatusQuery query, CancellationToken cancellationToken) =>
            _service.GetPublishStatusAsync(query.Id, query.TrackingId, cancellationToken);
    }
}
