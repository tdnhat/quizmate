using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Repositories
{
    public interface IQuizReviewRepository : IRepository<QuizReview>
    {
        /// <summary>The reviews of one quiz.</summary>
        IQueryable<QuizReview> GetQueryByQuiz(int quizId);

        /// <summary>Loads a tracked review of <paramref name="quizId"/> to change it, or null.</summary>
        Task<QuizReview?> FindByQuizAsync(int quizId, int id, CancellationToken cancellationToken);

        Task<bool> ExistsByAuthorAsync(int quizId, int authorId, CancellationToken cancellationToken);

        /// <summary>The mean rating of the quiz's reviews, or null when it has none.</summary>
        Task<double?> GetAverageRatingAsync(int quizId, CancellationToken cancellationToken);
    }
}
