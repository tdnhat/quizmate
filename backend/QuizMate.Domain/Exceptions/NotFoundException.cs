namespace QuizMate.Domain.Exceptions
{
    public class NotFoundException : Exception
    {
        public NotFoundException(string message = "The requested resource was not found.") : base(message) { }

        public static NotFoundException For(string entity, object id) => new($"{entity} '{id}' was not found.");
    }
}
