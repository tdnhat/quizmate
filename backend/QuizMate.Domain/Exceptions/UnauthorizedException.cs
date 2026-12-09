namespace QuizMate.Domain.Exceptions
{
    /// <summary>The caller is not signed in, or their credentials are wrong. Maps to 401.</summary>
    public class UnauthorizedException : Exception
    {
        public UnauthorizedException(string message = "You must be signed in to perform this action.") : base(message) { }
    }
}
