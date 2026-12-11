using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Queries.QuizPublishing
{
    public record ValidateQuizPublishQuery(int QuizId) : IQuery<QuizPublishValidationResponse>;

    internal sealed class ValidateQuizPublishQueryHandler : IQueryHandler<ValidateQuizPublishQuery, QuizPublishValidationResponse>
    {
        private readonly IQuizPublishQueryService _quizPublishQueryService;

        public ValidateQuizPublishQueryHandler(IQuizPublishQueryService quizPublishQueryService)
        {
            _quizPublishQueryService = quizPublishQueryService;
        }

        public Task<QuizPublishValidationResponse> HandleAsync(ValidateQuizPublishQuery query, CancellationToken cancellationToken) =>
            _quizPublishQueryService.ValidatePublishAsync(query.QuizId, cancellationToken);
    }
}
