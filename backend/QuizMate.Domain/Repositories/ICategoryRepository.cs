using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;

namespace QuizMate.Domain.Repositories
{
    public interface ICategoryRepository : IRepository<Category>
    {
    }

    public enum CategoryListing
    {
        All,
        Featured,
        /// <summary>Most quizzes first.</summary>
        Popular,
        /// <summary>Newest first.</summary>
        RecentlyAdded,
    }
}
