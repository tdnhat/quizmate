namespace QuizMate.Application.Abstractions
{
    /// <summary>The authenticated user of the current request, read from the JWT claims.</summary>
    public interface ICurrentUser
    {
        bool IsAuthenticated { get; }

        /// <summary>The user's id. Throws <see cref="QuizMate.Domain.Exceptions.UnauthorizedException"/> when the request is anonymous.</summary>
        int Id { get; }

        string Email { get; }
        string UserName { get; }
        bool IsAdmin { get; }
        bool IsInRole(string role);
    }
}
