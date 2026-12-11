using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.SavedQuizzes.Responses;

namespace QuizMate.Application.Quizzes.Queries.SavedQuizzes
{
    public record GetSavedQuizStatusQuery(int QuizId) : IQuery<SavedQuizStatusResponse>;

    internal sealed class GetSavedQuizStatusQueryHandler
        : IQueryHandler<GetSavedQuizStatusQuery, SavedQuizStatusResponse>
    {
        private readonly ISavedQuizQueryService _savedQuizQueryService;

        public GetSavedQuizStatusQueryHandler(ISavedQuizQueryService savedQuizQueryService)
        {
            _savedQuizQueryService = savedQuizQueryService;
        }

        public Task<SavedQuizStatusResponse> HandleAsync(GetSavedQuizStatusQuery query, CancellationToken cancellationToken) =>
            _savedQuizQueryService.GetStatusAsync(query.QuizId, cancellationToken);
    }

    public record GetSavedQuizzesQuery(ListQuizzesRequest Query) : IQuery<PagingResult<QuizSummaryResponse>>;

    internal sealed class GetSavedQuizzesQueryHandler
        : IQueryHandler<GetSavedQuizzesQuery, PagingResult<QuizSummaryResponse>>
    {
        private readonly ISavedQuizQueryService _savedQuizQueryService;

        public GetSavedQuizzesQueryHandler(ISavedQuizQueryService savedQuizQueryService)
        {
            _savedQuizQueryService = savedQuizQueryService;
        }

        public Task<PagingResult<QuizSummaryResponse>> HandleAsync(GetSavedQuizzesQuery query, CancellationToken cancellationToken) =>
            _savedQuizQueryService.ListAsync(query.Query, cancellationToken);
    }
}
