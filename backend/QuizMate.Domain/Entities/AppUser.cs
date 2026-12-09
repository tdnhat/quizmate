using QuizMate.Domain.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Identity;

namespace QuizMate.Domain.Entities
{
    public class AppUser : IdentityUser<int>, IAuditableEntity
    {
        public string AvatarUrl { get; private set; } = string.Empty; // Profile picture
        public string DisplayName { get; private set; } = string.Empty; // Display name
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow; // Created at
        // Relationships
        public List<Quiz> CreatedQuizzes { get; set; } = new(); // Quizzes created by user
        public List<Result> QuizResults { get; set; } = new(); // Quizzes user has completed
        public List<SavedQuiz> SavedQuizzes { get; set; } = new(); // Quizzes saved for later
        // public List<Team> Teams { get; set; } = new();

        private const string DefaultAvatarPrefix = "https://ui-avatars.com";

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