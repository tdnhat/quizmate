using QuizMate.Domain.Common;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Domain.Results.Repositories
{
    public interface IResultRepository : IRepository<Result>
    {
        Task<BestQuizResult?> GetBestAsync(int quizId, int userId, CancellationToken cancellationToken);
        Task<List<BestQuizResult>> ListBestByQuizAsync(int quizId, CancellationToken cancellationToken);
        IQueryable<Result> GetBestQueryByQuiz(int quizId, IReadOnlyCollection<int> userIds);
        Task<List<int>> ListQuizIdsWithResultsSinceAsync(DateTime sinceUtc, CancellationToken cancellationToken);

        Task<List<Result>> LockAndListPendingAnalyticsAsync(int resultId, int userId, CancellationToken cancellationToken);

        IQueryable<Result> GetByStudentSinceQuery(int studentId, DateTime sinceUtc);

        IQueryable<Result> GetByStudentsInPeriodQuery(IReadOnlyCollection<int> studentIds, DateTime fromUtc, DateTime toUtc);

        IQueryable<Result> GetByAssignmentQuery(int assignmentId);

        IQueryable<Result> GetByAssignmentsQuery(IReadOnlyCollection<int> assignmentIds);

        Task<int> LockAndCountByAssignmentAndUserAsync(int assignmentId, int userId, CancellationToken cancellationToken);
    }
}
