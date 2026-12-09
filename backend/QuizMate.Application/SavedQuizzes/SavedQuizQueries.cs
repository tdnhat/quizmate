using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quiz;

namespace QuizMate.Application.SavedQuizzes
{
    public record IsQuizSavedQuery(int QuizId) : IQuery<bool>;

    public record GetSavedQuizzesQuery(QuizQueryObject Query) : IQuery<PagingResult<QuizSummaryDto>>;

    internal sealed class IsQuizSavedHandler : IQueryHandler<IsQuizSavedQuery, bool>
    {
        private readonly SavedQuizService _service;

        public IsQuizSavedHandler(SavedQuizService service)
        {
            _service = service;
        }

        public Task<bool> HandleAsync(IsQuizSavedQuery query, CancellationToken cancellationToken) =>
            _service.IsSavedAsync(query.QuizId, cancellationToken);
    }

    internal sealed class GetSavedQuizzesHandler : IQueryHandler<GetSavedQuizzesQuery, PagingResult<QuizSummaryDto>>
    {
        private readonly SavedQuizService _service;

        public GetSavedQuizzesHandler(SavedQuizService service)
        {
            _service = service;
        }

        public Task<PagingResult<QuizSummaryDto>> HandleAsync(GetSavedQuizzesQuery query, CancellationToken cancellationToken) =>
            _service.ListAsync(query.Query, cancellationToken);
    }
}
