using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Quizzes
{
    public sealed class QuizReviewRepository
        : Repository<QuizReview>, IQuizReviewRepository
    {
        public QuizReviewRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public IQueryable<QuizReview> GetQueryByQuiz(int quizId) =>
            GetQuery(review => review.QuizId == quizId);

        public Task<QuizReview?> FindByQuizAsync(int quizId, int id, CancellationToken cancellationToken) =>
            GetQueryByQuiz(quizId).SingleOrDefaultAsync(review => review.Id == id, cancellationToken);

        public Task<bool> ExistsByAuthorAsync(int quizId, int authorId, CancellationToken cancellationToken) =>
            GetQueryByQuiz(quizId).AnyAsync(review => review.AuthorId == authorId, cancellationToken);

        public Task<double?> GetAverageRatingAsync(int quizId, CancellationToken cancellationToken) =>
            GetQueryByQuiz(quizId).AverageAsync(review => (double?)review.Rating, cancellationToken);
    }
}
