using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using QuizMate.Domain.Entities;
using QuizMate.Application.Interfaces;

namespace QuizMate.Infrastructure.Services
{
    public class TokenService : ITokenService
    {
        public const string IdVersionClaim = "quizmate_id_version";
        public const string IdVersion = "2";

        private readonly IConfiguration _config;
        private readonly SymmetricSecurityKey _key;
        public TokenService(IConfiguration config)
        {
            _config = config;
            var signingKey = config["JWT:SigningKey"]
                ?? throw new InvalidOperationException("JWT:SigningKey is required.");
            _key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(signingKey));
        }
        public string CreateToken(AppUser user, IEnumerable<string> roles)
        {
            var email = user.Email ?? throw new InvalidOperationException("Cannot issue a token for a user without an email.");
            var userName = user.UserName ?? throw new InvalidOperationException("Cannot issue a token for a user without a username.");
            var claims = new List<Claim>
            {
                new Claim(JwtRegisteredClaimNames.NameId, user.Id.ToString(System.Globalization.CultureInfo.InvariantCulture)),
                new Claim(IdVersionClaim, IdVersion),
                new Claim(JwtRegisteredClaimNames.Email, email),
                new Claim(JwtRegisteredClaimNames.GivenName, userName)
            };
            claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));

            var creds = new SigningCredentials(_key, SecurityAlgorithms.HmacSha512Signature);

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(claims),
                Expires = DateTime.UtcNow.AddDays(7),
                SigningCredentials = creds,
                Issuer = _config["JWT:Issuer"],
                Audience = _config["JWT:Audience"]
            };

            var tokenHandler = new JwtSecurityTokenHandler();

            var token = tokenHandler.CreateToken(tokenDescriptor);

            return tokenHandler.WriteToken(token);
        }
    }
}