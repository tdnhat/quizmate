using Microsoft.AspNetCore.Identity;
using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Domain.Account.Entities
{
    public partial class AppUser : IdentityUser<int>, IAuditableEntity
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
    }
}
