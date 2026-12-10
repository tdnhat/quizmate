using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Queries.QuizPublishing
{
    public record GetQuizPublishStatusQuery(int QuizId, int TrackingId) : IQuery<QuizPublishResponse>;

    internal sealed class GetQuizPublishStatusQueryHandler : IQueryHandler<GetQuizPublishStatusQuery, QuizPublishResponse>
    {
        private readonly IQuizPublishQueryService _service;

        public GetQuizPublishStatusQueryHandler(IQuizPublishQueryService service)
        {
            _service = service;
        }

        public Task<QuizPublishResponse> HandleAsync(GetQuizPublishStatusQuery query, CancellationToken cancellationToken) =>
            _service.GetPublishStatusAsync(query.QuizId, query.TrackingId, cancellationToken);
    }
}
