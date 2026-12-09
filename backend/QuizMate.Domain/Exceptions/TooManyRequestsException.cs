namespace QuizMate.Domain.Exceptions
{
    /// <summary>The caller used up a rate limit. Maps to 429 with a Retry-After header.</summary>
    public class TooManyRequestsException : Exception
    {
        public TooManyRequestsException(TimeSpan retryAfter, string message = "Too many requests. Please try again later.") : base(message)
        {
            RetryAfter = retryAfter;
        }

        /// <summary>How long until the limit lets the caller in again.</summary>
        public TimeSpan RetryAfter { get; }
    }
}
