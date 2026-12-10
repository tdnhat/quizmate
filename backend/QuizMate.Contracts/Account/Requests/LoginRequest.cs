using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.Account.Requests
{
    public class LoginRequest
    {
        /// <summary>Email address or username (used by managed child accounts).</summary>
        public string? Identifier { get; set; }

        /// <summary>Legacy V1 field; accepted when Identifier is omitted.</summary>
        public string? Email { get; set; }

        [Required]
        [MinLength(8)]
        public string Password { get; set; } = null!;

        public string ResolveIdentifier() =>
            !string.IsNullOrWhiteSpace(Identifier)
                ? Identifier.Trim()
                : Email?.Trim() ?? string.Empty;
    }
}
