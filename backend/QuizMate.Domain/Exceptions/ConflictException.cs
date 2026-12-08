namespace QuizMate.Domain.Exceptions
{
    public class ConflictException : Exception
    {
        public ConflictException(string message = "The request conflicts with the current state.") : base(message) { }
    }
}
