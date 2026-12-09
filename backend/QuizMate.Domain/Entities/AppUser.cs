using Microsoft.AspNetCore.Identity;
using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Domain.Entities
{
    public class AppUser : IdentityUser<int>, IAuditableEntity
    {
        /// <summary>The role every registered user gets.</summary>
        public const string DefaultRole = "User";

        private const string DefaultAvatarPrefix = "https://ui-avatars.com";

        public string AvatarUrl { get; private set; } = string.Empty; // Profile picture
        public string DisplayName { get; private set; } = string.Empty; // Display name
        public virtual DateTime CreatedAt { get; protected set; } // Created at

        // Relationships
        public virtual List<Quiz> CreatedQuizzes { get; protected set; } = new(); // Quizzes created by user
        public virtual List<Result> QuizResults { get; protected set; } = new(); // Quizzes user has completed
        public virtual List<SavedQuiz> SavedQuizzes { get; protected set; } = new(); // Quizzes saved for later

        public void SetCreatedAt(DateTime createdAt) => CreatedAt = createdAt;

        /// <summary>Whether the avatar is the generated initials image rather than an uploaded one.</summary>
        public bool HasDefaultAvatar => string.IsNullOrEmpty(AvatarUrl) || AvatarUrl.StartsWith(DefaultAvatarPrefix);

        /// <summary>A new account whose display name is the user name and whose avatar shows its initials.</summary>
        public static AppUser Register(string userName, string email) => new()
        {
            UserName = userName,
            Email = email,
            DisplayName = userName,
            AvatarUrl = DefaultAvatarUrl(userName),
        };

        /// <summary>Changes the fields that are given; an empty phone number clears it.</summary>
        public void UpdateProfile(string? displayName, string? email, string? userName, string? phoneNumber)
        {
            if (!string.IsNullOrWhiteSpace(userName) && userName != UserName)
            {
                // A generated avatar shows the user name's initials, so it follows the new name
                if (!string.IsNullOrEmpty(AvatarUrl) && HasDefaultAvatar)
                {
                    AvatarUrl = $"{DefaultAvatarPrefix}/api/?name={Uri.EscapeDataString(userName)}";
                }
                UserName = userName;
            }
            if (!string.IsNullOrWhiteSpace(displayName))
            {
                DisplayName = displayName;
            }
            if (!string.IsNullOrWhiteSpace(email))
            {
                Email = email;
            }
            if (phoneNumber != null)
            {
                PhoneNumber = phoneNumber;
            }
        }

        public void SetUploadedAvatar(string avatarUrl) => AvatarUrl = avatarUrl;

        public void ResetAvatar() => AvatarUrl = DefaultAvatarUrl(UserName);

        private static string DefaultAvatarUrl(string? userName) => $"{DefaultAvatarPrefix}/api/?name={userName}";
    }
}
