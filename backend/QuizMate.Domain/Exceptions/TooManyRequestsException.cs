namespace QuizMate.Domain.Exceptions
{
    public class TooManyRequestsException : Exception
    {
        public TooManyRequestsException(TimeSpan retryAfter, string message = "Too many requests. Please try again later.") : base(message)
        {
            RetryAfter = retryAfter;
        }

        public TimeSpan RetryAfter { get; }
    }
}
