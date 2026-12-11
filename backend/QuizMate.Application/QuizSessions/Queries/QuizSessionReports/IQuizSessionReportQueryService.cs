using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions.Queries.QuizSessionReports
{
    internal interface IQuizSessionReportQueryService : IFeatureService
    {
        Task<QuizSessionReportResponse> GetByIdAsync(int id, CancellationToken cancellationToken);
    }
}
