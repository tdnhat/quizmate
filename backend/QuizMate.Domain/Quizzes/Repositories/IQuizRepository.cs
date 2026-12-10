using System.Linq.Expressions;
using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Repositories
{
    /// <summary><see cref="IRepository{T}.GetQuery()"/> returns authoring quizzes only; published copies are read explicitly.</summary>
    public interface IQuizRepository : IRepository<Quiz>
    {
        Task<bool> SlugExistsAsync(string slug, int? exceptQuizId, CancellationToken cancellationToken);

        Task<bool> IsImageUsedByOtherUserAsync(string publicId, int userId, CancellationToken cancellationToken);

        Task<bool> IsImageInUseAsync(string publicId, CancellationToken cancellationToken);

        Task<bool> IsImageUsedByPublishedCopyAsync(string publicId, CancellationToken cancellationToken);

        /// <summary>Loads the tracked authoring quiz with its draft questions and answers.</summary>
        Task<Quiz?> GetWithQuestionsAsync(int id, CancellationToken cancellationToken, Expression<Func<Quiz, bool>>? scope = null);

        /// <summary>Reads the draft and its version together without tracking them for writes.</summary>
        Task<Quiz?> FindDraftWithQuestionsAsync(int quizId, CancellationToken cancellationToken);

        /// <summary>Loads an untracked published copy of the quiz with its questions and answers.</summary>
        Task<Quiz?> FindPublishedCopyAsync(int quizId, int publishedId, CancellationToken cancellationToken);

        /// <summary>Every published copy of the quiz, current and historical.</summary>
        IQueryable<Quiz> GetPublishedCopies(int quizId);

        /// <summary>Authoring quizzes and published copies that use the category.</summary>
        IQueryable<Quiz> GetCategoryReferences(int categoryId);

        /// <summary>Deletes the quiz; the database cascades its published copies, results and sessions.</summary>
        Task DeleteAsync(int quizId, CancellationToken cancellationToken);
    }
}
