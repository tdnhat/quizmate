using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quiz;

namespace QuizMate.Application.SavedQuizzes
{
    public record IsQuizSavedQuery(int QuizId) : IQuery<bool>;

    public record GetSavedQuizzesQuery(QuizQueryObject Query) : IQuery<PagingResult<QuizSummaryResponse>>;

    internal sealed class IsQuizSavedHandler : IQueryHandler<IsQuizSavedQuery, bool>
    {
        private readonly ISavedQuizService _service;

        public IsQuizSavedHandler(ISavedQuizService service)
        {
            _service = service;
        }

        public Task<bool> HandleAsync(IsQuizSavedQuery query, CancellationToken cancellationToken) =>
            _service.IsSavedAsync(query.QuizId, cancellationToken);
    }

    internal sealed class GetSavedQuizzesHandler : IQueryHandler<GetSavedQuizzesQuery, PagingResult<QuizSummaryResponse>>
    {
        private readonly ISavedQuizService _service;

        public GetSavedQuizzesHandler(ISavedQuizService service)
        {
            _service = service;
        }

        public Task<PagingResult<QuizSummaryResponse>> HandleAsync(GetSavedQuizzesQuery query, CancellationToken cancellationToken) =>
            _service.ListAsync(query.Query, cancellationToken);
    }
}
