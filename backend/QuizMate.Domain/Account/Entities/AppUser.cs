using Microsoft.AspNetCore.Identity;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Domain.Account.Entities
{
    public partial class AppUser : IdentityUser<int>, IAuditableEntity
    {
        private const string DefaultAvatarPrefix = "https://ui-avatars.com";
        public const int PreferredLocaleMaxLength = 16;

        public string AvatarUrl { get; private set; } = string.Empty;
        public string DisplayName { get; private set; } = string.Empty;
        public PersonaType DefaultPersona { get; private set; } = PersonaType.Student;
        public bool IsManagedChild { get; private set; }
        public string PreferredLocale { get; private set; } = "en-US";
        public virtual DateTime CreatedAt { get; protected set; }

        public virtual StudentProfile? StudentProfile { get; protected set; }
        public virtual TeacherProfile? TeacherProfile { get; protected set; }
        public virtual List<Quiz> CreatedQuizzes { get; protected set; } = [];
        public virtual List<Result> QuizResults { get; protected set; } = [];
        public virtual List<SavedQuiz> SavedQuizzes { get; protected set; } = [];
    }
}
