namespace QuizMate.Domain.Categories.Repositories
{
    /// <summary>Which categories a list returns, and in which order.</summary>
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
