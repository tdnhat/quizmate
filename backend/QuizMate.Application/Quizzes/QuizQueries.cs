using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quiz;

namespace QuizMate.Application.Quizzes
{
    public record GetQuizzesQuery(QuizQueryObject Query) : IQuery<PagingResult<QuizSummaryDto>>;

    /// <summary>The current user's quizzes.</summary>
    public record GetMyQuizzesQuery(QuizQueryObject Query) : IQuery<PagingResult<QuizSummaryDto>>;

    public record GetQuizzesByCategoryQuery(string CategorySlug, QuizQueryObject Query) : IQuery<PagingResult<QuizSummaryDto>>;

    public record GetQuizByIdQuery(int Id) : IQuery<TakeQuizResponse>;

    public record GetQuizBySlugQuery(string Slug) : IQuery<TakeQuizResponse>;

    internal sealed class GetQuizzesHandler : IQueryHandler<GetQuizzesQuery, PagingResult<QuizSummaryDto>>
    {
        private readonly IQuizService _service;

        public GetQuizzesHandler(IQuizService service)
        {
            _service = service;
        }

        public Task<PagingResult<QuizSummaryDto>> HandleAsync(GetQuizzesQuery query, CancellationToken cancellationToken) =>
            _service.ListAsync(query.Query, cancellationToken);
    }

    internal sealed class GetMyQuizzesHandler : IQueryHandler<GetMyQuizzesQuery, PagingResult<QuizSummaryDto>>
    {
        private readonly IQuizService _service;

        public GetMyQuizzesHandler(IQuizService service)
        {
            _service = service;
        }

        public Task<PagingResult<QuizSummaryDto>> HandleAsync(GetMyQuizzesQuery query, CancellationToken cancellationToken) =>
            _service.ListMineAsync(query.Query, cancellationToken);
    }

    internal sealed class GetQuizzesByCategoryHandler : IQueryHandler<GetQuizzesByCategoryQuery, PagingResult<QuizSummaryDto>>
    {
        private readonly IQuizService _service;

        public GetQuizzesByCategoryHandler(IQuizService service)
        {
            _service = service;
        }

        public Task<PagingResult<QuizSummaryDto>> HandleAsync(GetQuizzesByCategoryQuery query, CancellationToken cancellationToken) =>
            _service.ListByCategoryAsync(query.CategorySlug, query.Query, cancellationToken);
    }

    internal sealed class GetQuizByIdHandler : IQueryHandler<GetQuizByIdQuery, TakeQuizResponse>
    {
        private readonly IQuizService _service;

        public GetQuizByIdHandler(IQuizService service)
        {
            _service = service;
        }

        public Task<TakeQuizResponse> HandleAsync(GetQuizByIdQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.Id, cancellationToken);
    }

    internal sealed class GetQuizBySlugHandler : IQueryHandler<GetQuizBySlugQuery, TakeQuizResponse>
    {
        private readonly IQuizService _service;

        public GetQuizBySlugHandler(IQuizService service)
        {
            _service = service;
        }

        public Task<TakeQuizResponse> HandleAsync(GetQuizBySlugQuery query, CancellationToken cancellationToken) =>
            _service.GetBySlugAsync(query.Slug, cancellationToken);
    }
}
