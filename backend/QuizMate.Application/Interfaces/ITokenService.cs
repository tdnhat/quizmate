using QuizMate.Domain.Account.Entities;

namespace QuizMate.Application.Interfaces
{
    public sealed record GuestSessionTokenResult(string Token, DateTime ExpiresAt);

    public interface ITokenService
    {
        string CreateToken(AppUser user, IEnumerable<string> roles);

        GuestSessionTokenResult CreateGuestSessionToken(int sessionId, Guid guestId, string displayName, TimeSpan lifetime);
    }
}
