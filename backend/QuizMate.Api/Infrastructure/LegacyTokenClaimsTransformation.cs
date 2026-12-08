using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using QuizMate.Domain.Entities;

namespace QuizMate.Api.Infrastructure
{
    /// <summary>
    /// Tokens issued before the user id claim was added (valid for 7 days) only carry the email.
    /// Adds the NameIdentifier claim for them so <see cref="HttpCurrentUser"/> works.
    /// Remove once every token issued before this change has expired.
    /// </summary>
    public sealed class LegacyTokenClaimsTransformation(UserManager<AppUser> userManager) : IClaimsTransformation
    {
        public async Task<ClaimsPrincipal> TransformAsync(ClaimsPrincipal principal)
        {
            if (principal.Identity?.IsAuthenticated != true || principal.HasClaim(c => c.Type == ClaimTypes.NameIdentifier))
            {
                return principal;
            }

            var email = principal.FindFirstValue(ClaimTypes.Email);
            var user = string.IsNullOrEmpty(email) ? null : await userManager.FindByEmailAsync(email);
            if (user == null)
            {
                return principal;
            }

            var transformed = principal.Clone();
            ((ClaimsIdentity)transformed.Identity!).AddClaim(new Claim(ClaimTypes.NameIdentifier, user.Id));
            return transformed;
        }
    }
}
