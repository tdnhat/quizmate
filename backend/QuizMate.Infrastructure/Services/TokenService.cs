using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using QuizMate.Domain.Account.Entities;
using QuizMate.Application.Interfaces;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.Services
{
    [ScopedService(typeof(ITokenService))]
    public class TokenService : ITokenService
    {
        public const string IdVersionClaim = "quizmate_id_version";
        public const string IdVersion = "3";
        public const string SecurityStampClaim = "quizmate_security_stamp";
        public const string TokenTypeClaim = "quizmate_token_type";
        public const string GuestSessionTokenType = "guest_session";
        public const string GuestIdClaim = "quizmate_guest_id";
        public const string GuestSessionIdClaim = "quizmate_session_id";

        private readonly JwtSettings _jwtSettings;
        private readonly SymmetricSecurityKey _symmetricSecurityKey;
        private readonly TimeProvider _timeProvider;

        public TokenService(IOptions<JwtSettings> options, TimeProvider timeProvider)
        {
            _jwtSettings = options.Value;
            _timeProvider = timeProvider;
            var signingKey = _jwtSettings.SigningKey
                ?? throw new InvalidOperationException($"{JwtSettings.SectionName}:{nameof(JwtSettings.SigningKey)} is required.");
            _symmetricSecurityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(signingKey));
        }
        public string CreateToken(AppUser user, IEnumerable<string> roles)
        {
            var userName = user.UserName ?? throw new InvalidOperationException("Cannot issue a token for a user without a username.");
            var securityStamp = user.SecurityStamp ?? throw new InvalidOperationException("Cannot issue a token for a user without a security stamp.");
            var claims = new List<Claim>
            {
                new Claim(JwtRegisteredClaimNames.NameId, user.Id.ToString(System.Globalization.CultureInfo.InvariantCulture)),
                new Claim(IdVersionClaim, IdVersion),
                new Claim(SecurityStampClaim, securityStamp),
                new Claim(JwtRegisteredClaimNames.GivenName, userName)
            };
            // A managed child signs in with a username and has no email, so the claim is optional.
            if (!string.IsNullOrEmpty(user.Email))
            {
                claims.Add(new Claim(JwtRegisteredClaimNames.Email, user.Email));
            }
            claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));

            var creds = new SigningCredentials(_symmetricSecurityKey, SecurityAlgorithms.HmacSha512Signature);

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(claims),
                Expires = _timeProvider.GetUtcNow().UtcDateTime.AddDays(7),
                SigningCredentials = creds,
                Issuer = _jwtSettings.Issuer,
                Audience = _jwtSettings.Audience
            };

            var tokenHandler = new JwtSecurityTokenHandler();

            var token = tokenHandler.CreateToken(tokenDescriptor);

            return tokenHandler.WriteToken(token);
        }

        public GuestSessionTokenResult CreateGuestSessionToken(int sessionId, Guid guestId, string displayName, TimeSpan lifetime)
        {
            var expiresAt = _timeProvider.GetUtcNow().UtcDateTime.Add(lifetime);
            var claims = new List<Claim>
            {
                new Claim(TokenTypeClaim, GuestSessionTokenType),
                new Claim(GuestIdClaim, guestId.ToString("D")),
                new Claim(GuestSessionIdClaim, sessionId.ToString(System.Globalization.CultureInfo.InvariantCulture)),
                new Claim(JwtRegisteredClaimNames.GivenName, displayName),
            };

            var creds = new SigningCredentials(_symmetricSecurityKey, SecurityAlgorithms.HmacSha512Signature);
            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(claims),
                Expires = expiresAt,
                SigningCredentials = creds,
                Issuer = _jwtSettings.Issuer,
                Audience = _jwtSettings.Audience
            };

            var tokenHandler = new JwtSecurityTokenHandler();
            var token = tokenHandler.CreateToken(tokenDescriptor);

            return new GuestSessionTokenResult(tokenHandler.WriteToken(token), expiresAt);
        }
    }
}
