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

        private readonly JwtSettings _settings;
        private readonly SymmetricSecurityKey _key;
        private readonly TimeProvider _timeProvider;

        public TokenService(IOptions<JwtSettings> options, TimeProvider timeProvider)
        {
            _settings = options.Value;
            _timeProvider = timeProvider;
            var signingKey = _settings.SigningKey
                ?? throw new InvalidOperationException($"{JwtSettings.SectionName}:{nameof(JwtSettings.SigningKey)} is required.");
            _key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(signingKey));
        }
        public string CreateToken(AppUser user, IEnumerable<string> roles)
        {
            var email = user.Email ?? throw new InvalidOperationException("Cannot issue a token for a user without an email.");
            var userName = user.UserName ?? throw new InvalidOperationException("Cannot issue a token for a user without a username.");
            var securityStamp = user.SecurityStamp ?? throw new InvalidOperationException("Cannot issue a token for a user without a security stamp.");
            var claims = new List<Claim>
            {
                new Claim(JwtRegisteredClaimNames.NameId, user.Id.ToString(System.Globalization.CultureInfo.InvariantCulture)),
                new Claim(IdVersionClaim, IdVersion),
                new Claim(SecurityStampClaim, securityStamp),
                new Claim(JwtRegisteredClaimNames.Email, email),
                new Claim(JwtRegisteredClaimNames.GivenName, userName)
            };
            claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));

            var creds = new SigningCredentials(_key, SecurityAlgorithms.HmacSha512Signature);

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(claims),
                Expires = _timeProvider.GetUtcNow().UtcDateTime.AddDays(7),
                SigningCredentials = creds,
                Issuer = _settings.Issuer,
                Audience = _settings.Audience
            };

            var tokenHandler = new JwtSecurityTokenHandler();

            var token = tokenHandler.CreateToken(tokenDescriptor);

            return tokenHandler.WriteToken(token);
        }
    }
}
