namespace QuizMate.Application.Abstractions
{
    public interface ICurrentUser
    {
        bool IsAuthenticated { get; }
        bool IsGuest { get; }

        /// <summary>The user's id. Throws <see cref="QuizMate.Domain.Exceptions.UnauthorizedException"/> when the request is anonymous or a guest session.</summary>
        int Id { get; }

        Guid? GuestId { get; }
        int? GuestSessionId { get; }
        string WsOwnerKey { get; }

        string Email { get; }
        string UserName { get; }
        bool IsAdmin { get; }
        bool IsInRole(string role);

        /// <summary>From the HTTP connection header or the current hub event, when available.</summary>
        string? WsConnectionId { get; }
    }
}
