using System.Security.Claims;
using QuizMate.Domain.Exceptions;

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
