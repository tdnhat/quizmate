using System.Security.Claims;
using QuizMate.Domain.Exceptions;
using QuizMate.Infrastructure.Services;

namespace QuizMate.Api.Extensions
{
    public static class ClaimsExtensions
    {
        public static string GetUsername(this ClaimsPrincipal user)
        {
            return user.FindFirst(ClaimTypes.GivenName)?.Value ?? string.Empty;
        }

        public static string GetEmail(this ClaimsPrincipal user)
        {
            return user.FindFirst(ClaimTypes.Email)?.Value ?? string.Empty;
        }

        public static bool IsGuestSession(this ClaimsPrincipal user)
        {
            return string.Equals(
                user.FindFirst(TokenService.TokenTypeClaim)?.Value,
                TokenService.GuestSessionTokenType,
                StringComparison.Ordinal);
        }

        public static bool TryGetGuestId(this ClaimsPrincipal user, out Guid guestId)
        {
            return Guid.TryParse(user.FindFirst(TokenService.GuestIdClaim)?.Value, out guestId) && guestId != Guid.Empty;
        }

        public static bool TryGetGuestSessionId(this ClaimsPrincipal user, out int sessionId)
        {
            return int.TryParse(user.FindFirst(TokenService.GuestSessionIdClaim)?.Value, out sessionId) && sessionId > 0;
        }

        public static int GetUserId(this ClaimsPrincipal user)
        {
            return user.TryGetUserId(out var id)
                ? id
                : throw new UnauthorizedException("The request has no authenticated user.");
        }

        /// <summary>True when the principal carries a positive integer <see cref="ClaimTypes.NameIdentifier"/>.</summary>
        public static bool TryGetUserId(this ClaimsPrincipal user, out int id)
        {
            return int.TryParse(user.FindFirst(ClaimTypes.NameIdentifier)?.Value, out id) && id > 0;
        }
    }
}
