namespace QuizMate.Application.Abstractions
{
    public interface ICurrentUser
    {
        bool IsAuthenticated { get; }
        bool IsGuest { get; }

        int Id { get; }

        Guid? GuestId { get; }
        int? GuestSessionId { get; }
        string WsOwnerKey { get; }

        string Email { get; }
        string UserName { get; }
        bool IsAdmin { get; }
        bool IsInRole(string role);

        string? WsConnectionId { get; }
        string? Locale { get; }
    }
}
