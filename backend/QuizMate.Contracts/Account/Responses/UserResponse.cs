using System.Linq.Expressions;
using QuizMate.Domain.Account.Entities;

namespace QuizMate.Contracts.Account.Responses
{
    /// <summary>Quiz responses embed the author with an empty token and role.</summary>
    public class UserResponse
    {
        public int Id { get; set; }
        public string? Email { get; set; }
        public string? UserName { get; set; }
        public string DisplayName { get; set; } = string.Empty;
        public string AvatarUrl { get; set; } = string.Empty;
        public string? PhoneNumber { get; set; }
        public string Role { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public string Token { get; set; } = string.Empty;

        public static Expression<Func<AppUser, UserResponse>> GetSelection(string token, string role) => user => new UserResponse
        {
            Id = user.Id,
            Email = user.Email,
            UserName = user.UserName,
            DisplayName = user.DisplayName,
            AvatarUrl = user.AvatarUrl,
            PhoneNumber = user.PhoneNumber,
            Role = role,
            CreatedAt = user.CreatedAt,
            Token = token,
        };
    }
}
