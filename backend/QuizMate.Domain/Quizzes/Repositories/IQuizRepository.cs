using System.Linq.Expressions;
using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Repositories
{
    public interface IQuizRepository : IRepository<Quiz>
    {
        Task<bool> IsImageUsedByOtherUserAsync(string publicId, int userId, CancellationToken cancellationToken);

        Task<bool> IsImageInUseAsync(string publicId, CancellationToken cancellationToken);

        Task<bool> IsImageUsedByPublishedCopyOrBankItemAsync(string publicId, CancellationToken cancellationToken);

        Task<Quiz?> GetWithQuestionsAsync(int id, CancellationToken cancellationToken, Expression<Func<Quiz, bool>>? scope = null);

        Task<Quiz?> FindDraftWithQuestionsAsync(int quizId, CancellationToken cancellationToken);

        Task<Quiz?> FindPublishedCopyAsync(int quizId, int publishedId, CancellationToken cancellationToken);

        IQueryable<Quiz> GetPublishedCopies(int quizId);

        Task DeleteAsync(int quizId, CancellationToken cancellationToken);
    }
}
