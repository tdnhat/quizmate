using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quiz;

namespace QuizMate.Application.SavedQuizzes
{
    public record IsQuizSavedQuery(int QuizId) : IQuery<bool>;

    public record GetSavedQuizzesQuery(QuizQueryObject Query) : IQuery<PagingResult<QuizSummaryDto>>;

    internal sealed class IsQuizSavedHandler(SavedQuizService service) : IQueryHandler<IsQuizSavedQuery, bool>
    {
        public Task<bool> HandleAsync(IsQuizSavedQuery query, CancellationToken cancellationToken) =>
            service.IsSavedAsync(query.QuizId, cancellationToken);
    }

    internal sealed class GetSavedQuizzesHandler(SavedQuizService service) : IQueryHandler<GetSavedQuizzesQuery, PagingResult<QuizSummaryDto>>
    {
        public Task<PagingResult<QuizSummaryDto>> HandleAsync(GetSavedQuizzesQuery query, CancellationToken cancellationToken) =>
            service.ListAsync(query.Query, cancellationToken);
    }
}
