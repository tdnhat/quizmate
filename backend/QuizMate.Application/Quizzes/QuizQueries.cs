using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Quiz;

namespace QuizMate.Application.Quizzes
{
    public record GetQuizzesQuery(QuizQueryObject Query) : IQuery<List<QuizSummaryDto>>;

    /// <summary>The current user's quizzes.</summary>
    public record GetMyQuizzesQuery(QuizQueryObject Query) : IQuery<List<QuizSummaryDto>>;

    public record GetQuizzesByCategoryQuery(string CategorySlug) : IQuery<List<QuizSummaryDto>>;

    public record GetQuizByIdQuery(int Id) : IQuery<TakeQuizResponse>;

    public record GetQuizBySlugQuery(string Slug) : IQuery<TakeQuizResponse>;

    internal sealed class GetQuizzesHandler(QuizService service) : IQueryHandler<GetQuizzesQuery, List<QuizSummaryDto>>
    {
        public Task<List<QuizSummaryDto>> HandleAsync(GetQuizzesQuery query, CancellationToken cancellationToken) =>
            service.ListAsync(query.Query, cancellationToken);
    }

    internal sealed class GetMyQuizzesHandler(QuizService service) : IQueryHandler<GetMyQuizzesQuery, List<QuizSummaryDto>>
    {
        public Task<List<QuizSummaryDto>> HandleAsync(GetMyQuizzesQuery query, CancellationToken cancellationToken) =>
            service.ListMineAsync(query.Query, cancellationToken);
    }

    internal sealed class GetQuizzesByCategoryHandler(QuizService service) : IQueryHandler<GetQuizzesByCategoryQuery, List<QuizSummaryDto>>
    {
        public Task<List<QuizSummaryDto>> HandleAsync(GetQuizzesByCategoryQuery query, CancellationToken cancellationToken) =>
            service.ListByCategoryAsync(query.CategorySlug, cancellationToken);
    }

    internal sealed class GetQuizByIdHandler(QuizService service) : IQueryHandler<GetQuizByIdQuery, TakeQuizResponse>
    {
        public Task<TakeQuizResponse> HandleAsync(GetQuizByIdQuery query, CancellationToken cancellationToken) =>
            service.GetByIdAsync(query.Id, cancellationToken);
    }

    internal sealed class GetQuizBySlugHandler(QuizService service) : IQueryHandler<GetQuizBySlugQuery, TakeQuizResponse>
    {
        public Task<TakeQuizResponse> HandleAsync(GetQuizBySlugQuery query, CancellationToken cancellationToken) =>
            service.GetBySlugAsync(query.Slug, cancellationToken);
    }
}
