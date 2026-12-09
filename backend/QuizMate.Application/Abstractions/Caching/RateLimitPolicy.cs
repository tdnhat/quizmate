namespace QuizMate.Application.Abstractions.Caching
{
    public enum RateLimitPolicy
    {
        /// <summary>Failed sign-ins per email.</summary>
        LoginFailure,

        /// <summary>AI quiz drafts per user.</summary>
        QuizGeneration,
    }
}
