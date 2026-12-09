using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Repositories
{
    public interface IQuizReviewRepository : IRepository<QuizReview>
    {
        IQueryable<QuizReview> GetQueryByQuiz(int quizId);

        Task<QuizReview?> FindByQuizAsync(int quizId, int id, CancellationToken cancellationToken);

        Task<bool> ExistsByAuthorAsync(int quizId, int authorId, CancellationToken cancellationToken);

        Task<double?> GetAverageRatingAsync(int quizId, CancellationToken cancellationToken);
    }
}
