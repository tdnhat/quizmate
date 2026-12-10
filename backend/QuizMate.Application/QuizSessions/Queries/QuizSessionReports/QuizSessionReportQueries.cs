using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions.Queries.QuizSessionReports
{
    public record GetQuizSessionReportQuery(int SessionId) : IQuery<QuizSessionReportResponse>;

    internal sealed class GetQuizSessionReportQueryHandler : IQueryHandler<GetQuizSessionReportQuery, QuizSessionReportResponse>
    {
        private readonly IQuizSessionReportQueryService _service;

        public GetQuizSessionReportQueryHandler(IQuizSessionReportQueryService service)
        {
            _service = service;
        }

        public Task<QuizSessionReportResponse> HandleAsync(GetQuizSessionReportQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.SessionId, cancellationToken);
    }
}
