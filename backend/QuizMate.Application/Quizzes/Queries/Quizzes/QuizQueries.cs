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
        private readonly IQuizQueryService _quizQueryService;

        public GetQuizzesQueryHandler(IQuizQueryService quizQueryService)
        {
            _quizQueryService = quizQueryService;
        }

        public Task<PagingResult<QuizSummaryResponse>> HandleAsync(GetQuizzesQuery query, CancellationToken cancellationToken) =>
            _quizQueryService.ListAsync(query.Query, cancellationToken);
    }

    public record GetMyQuizzesQuery(ListQuizzesRequest Query) : IQuery<PagingResult<QuizSummaryResponse>>;

    internal sealed class GetMyQuizzesQueryHandler
        : IQueryHandler<GetMyQuizzesQuery, PagingResult<QuizSummaryResponse>>
    {
        private readonly IQuizQueryService _quizQueryService;

        public GetMyQuizzesQueryHandler(IQuizQueryService quizQueryService)
        {
            _quizQueryService = quizQueryService;
        }

        public Task<PagingResult<QuizSummaryResponse>> HandleAsync(GetMyQuizzesQuery query, CancellationToken cancellationToken) =>
            _quizQueryService.ListMineAsync(query.Query, cancellationToken);
    }

    public record GetManageQuizzesQuery(ListQuizzesRequest Query) : IQuery<PagingResult<QuizSummaryResponse>>;

    internal sealed class GetManageQuizzesQueryHandler
        : IQueryHandler<GetManageQuizzesQuery, PagingResult<QuizSummaryResponse>>
    {
        private readonly IQuizQueryService _quizQueryService;

        public GetManageQuizzesQueryHandler(IQuizQueryService quizQueryService)
        {
            _quizQueryService = quizQueryService;
        }

        public Task<PagingResult<QuizSummaryResponse>> HandleAsync(GetManageQuizzesQuery query, CancellationToken cancellationToken) =>
            _quizQueryService.ListManageAsync(query.Query, cancellationToken);
    }

    public record GetQuizzesBySubjectQuery(string SubjectSlug, ListQuizzesRequest Query) : IQuery<PagingResult<QuizSummaryResponse>>;

    internal sealed class GetQuizzesBySubjectQueryHandler
        : IQueryHandler<GetQuizzesBySubjectQuery, PagingResult<QuizSummaryResponse>>
    {
        private readonly IQuizQueryService _quizQueryService;

        public GetQuizzesBySubjectQueryHandler(IQuizQueryService quizQueryService)
        {
            _quizQueryService = quizQueryService;
        }

        public Task<PagingResult<QuizSummaryResponse>> HandleAsync(GetQuizzesBySubjectQuery query, CancellationToken cancellationToken) =>
            _quizQueryService.ListBySubjectAsync(query.SubjectSlug, query.Query, cancellationToken);
    }

    public record GetQuizByIdQuery(int Id) : IQuery<TakeQuizResponse>;

    internal sealed class GetQuizByIdQueryHandler
        : IQueryHandler<GetQuizByIdQuery, TakeQuizResponse>
    {
        private readonly IQuizQueryService _quizQueryService;

        public GetQuizByIdQueryHandler(IQuizQueryService quizQueryService)
        {
            _quizQueryService = quizQueryService;
        }

        public Task<TakeQuizResponse> HandleAsync(GetQuizByIdQuery query, CancellationToken cancellationToken) =>
            _quizQueryService.GetByIdAsync(query.Id, cancellationToken);
    }

    public record GetQuizForEditQuery(int Id) : IQuery<QuizResponse>;

    internal sealed class GetQuizForEditQueryHandler
        : IQueryHandler<GetQuizForEditQuery, QuizResponse>
    {
        private readonly IQuizQueryService _quizQueryService;

        public GetQuizForEditQueryHandler(IQuizQueryService quizQueryService)
        {
            _quizQueryService = quizQueryService;
        }

        public Task<QuizResponse> HandleAsync(GetQuizForEditQuery query, CancellationToken cancellationToken) =>
            _quizQueryService.GetForEditAsync(query.Id, cancellationToken);
    }
}
