namespace QuizMate.Domain.Exceptions
{
    public class UnauthorizedException : Exception
    {
        public UnauthorizedException(string message = "You must be signed in to perform this action.") : base(message) { }
    }
}
