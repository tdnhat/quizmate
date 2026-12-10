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
    }
}
