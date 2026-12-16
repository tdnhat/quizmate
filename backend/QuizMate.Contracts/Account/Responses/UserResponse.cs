using System.Linq.Expressions;
using QuizMate.Domain.Account.Entities;

namespace QuizMate.Contracts.Account.Responses
{
    public class UserResponse
    {
        public int Id { get; set; }
        public string? Email { get; set; }
        public string? UserName { get; set; }
        public string DisplayName { get; set; } = string.Empty;
        public string AvatarUrl { get; set; } = string.Empty;
        public string? PhoneNumber { get; set; }
        public string Role { get; set; } = string.Empty;
        public string DefaultPersona { get; set; } = string.Empty;
        public bool IsManagedChild { get; set; }
        public string PreferredLocale { get; set; } = "en-US";
        public List<string> Personas { get; set; } = [];
        public StudentProfileResponse? StudentProfile { get; set; }
        public TeacherProfileResponse? TeacherProfile { get; set; }
        public DateTime CreatedAt { get; set; }
        public string Token { get; set; } = string.Empty;

        public static Expression<Func<AppUser, UserResponse>> GetSelection(string token, string role) =>
            GetSelection(token, role, []);

        public static Expression<Func<AppUser, UserResponse>> GetSelection(string token, string role, ICollection<string> personas)
        {
            var personaList = personas.ToList();
            return user => new UserResponse
            {
                Id = user.Id,
                Email = user.Email,
                UserName = user.UserName,
                DisplayName = user.DisplayName,
                AvatarUrl = user.AvatarUrl,
                PhoneNumber = user.PhoneNumber,
                Role = role,
                DefaultPersona = user.DefaultPersona.ToString(),
                IsManagedChild = user.IsManagedChild,
                PreferredLocale = user.PreferredLocale,
                Personas = personaList,
                StudentProfile = user.StudentProfile != null
                    ? new StudentProfileResponse
                    {
                        EducationStage = user.StudentProfile.EducationStage != null
                            ? user.StudentProfile.EducationStage.Value.ToString()
                            : null,
                        CurriculumId = user.StudentProfile.CurriculumId,
                        GradeId = user.StudentProfile.GradeId,
                        FavoriteSubjectIds = user.StudentProfile.FavoriteSubjectIds,
                        OnboardingDismissed = user.StudentProfile.OnboardingDismissed,
                        LearningGoal = user.StudentProfile.LearningGoal,
                    }
                    : null,
                TeacherProfile = user.TeacherProfile != null
                    ? new TeacherProfileResponse
                    {
                        Bio = user.TeacherProfile.Bio,
                        Specialization = user.TeacherProfile.Specialization,
                        OrganizationName = user.TeacherProfile.OrganizationName,
                    }
                    : null,
                CreatedAt = user.CreatedAt,
                Token = token,
            };
        }
    }
}
