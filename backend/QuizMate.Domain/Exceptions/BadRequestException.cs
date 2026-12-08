namespace QuizMate.Domain.Exceptions
{
    public class BadRequestException : Exception
    {
        public BadRequestException(string message = "The request is invalid.") : base(message) { }
    }
}
