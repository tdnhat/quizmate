using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Queries.QuizPublishing
{
    public record GetQuizPublishStatusQuery(int QuizId, int TrackingId) : IQuery<QuizPublishResponse>;

    internal sealed class GetQuizPublishStatusQueryHandler : IQueryHandler<GetQuizPublishStatusQuery, QuizPublishResponse>
    {
        private readonly IQuizPublishQueryService _quizPublishQueryService;

        public GetQuizPublishStatusQueryHandler(IQuizPublishQueryService quizPublishQueryService)
        {
            _quizPublishQueryService = quizPublishQueryService;
        }

        public Task<QuizPublishResponse> HandleAsync(GetQuizPublishStatusQuery query, CancellationToken cancellationToken) =>
            _quizPublishQueryService.GetPublishStatusAsync(query.QuizId, query.TrackingId, cancellationToken);
    }
}
