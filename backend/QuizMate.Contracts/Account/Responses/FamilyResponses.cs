using System.Linq.Expressions;
using QuizMate.Domain.Account.Entities;

namespace QuizMate.Contracts.Account.Responses
{
    public sealed class StudentProfileResponse
    {
        public string? EducationStage { get; set; }
        public int? CurriculumId { get; set; }
        public int? GradeId { get; set; }
        public int[]? FavoriteSubjectIds { get; set; }
        public bool OnboardingDismissed { get; set; }
        public string? LearningGoal { get; set; }

        public static Expression<Func<StudentProfile, StudentProfileResponse>> GetSelection() =>
            profile => new StudentProfileResponse
            {
                EducationStage = profile.EducationStage != null ? profile.EducationStage.Value.ToString() : null,
                CurriculumId = profile.CurriculumId,
                GradeId = profile.GradeId,
                FavoriteSubjectIds = profile.FavoriteSubjectIds,
                OnboardingDismissed = profile.OnboardingDismissed,
                LearningGoal = profile.LearningGoal,
            };
    }

    public sealed class TeacherProfileResponse
    {
        public string? Bio { get; set; }
        public string? Specialization { get; set; }
        public string? OrganizationName { get; set; }

        public static Expression<Func<TeacherProfile, TeacherProfileResponse>> GetSelection() =>
            profile => new TeacherProfileResponse
            {
                Bio = profile.Bio,
                Specialization = profile.Specialization,
                OrganizationName = profile.OrganizationName,
            };
    }

    public sealed class FamilyInviteResponse
    {
        public int LinkId { get; set; }
        public string InviteCode { get; set; } = string.Empty;
        public DateTime ExpiresAt { get; set; }
    }

    public sealed class ParentStudentLinkResponse
    {
        public int LinkId { get; set; }
        public int ParentId { get; set; }
        public int StudentId { get; set; }
        public string LinkType { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime? LinkedAt { get; set; }
    }

    public sealed class LinkedChildResponse
    {
        public int LinkId { get; set; }
        public int StudentId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
        public string AvatarUrl { get; set; } = string.Empty;
        public bool IsManagedChild { get; set; }
        public string LinkType { get; set; } = string.Empty;
        public DateTime? LinkedAt { get; set; }
        public StudentProfileResponse? StudentProfile { get; set; }

        public static Expression<Func<ParentStudentLink, LinkedChildResponse>> GetSelection() =>
            link => new LinkedChildResponse
            {
                LinkId = link.Id,
                StudentId = link.StudentId!.Value,
                UserName = link.Student!.UserName!,
                DisplayName = link.Student.DisplayName,
                AvatarUrl = link.Student.AvatarUrl,
                IsManagedChild = link.Student.IsManagedChild,
                LinkType = link.LinkType.ToString(),
                LinkedAt = link.LinkedAt,
                StudentProfile = link.Student.StudentProfile != null
                    ? new StudentProfileResponse
                    {
                        EducationStage = link.Student.StudentProfile.EducationStage != null
                            ? link.Student.StudentProfile.EducationStage.Value.ToString()
                            : null,
                        CurriculumId = link.Student.StudentProfile.CurriculumId,
                        GradeId = link.Student.StudentProfile.GradeId,
                        FavoriteSubjectIds = link.Student.StudentProfile.FavoriteSubjectIds,
                        OnboardingDismissed = link.Student.StudentProfile.OnboardingDismissed,
                        LearningGoal = link.Student.StudentProfile.LearningGoal,
                    }
                    : null,
            };
    }

    public sealed class LinkedParentResponse
    {
        public int LinkId { get; set; }
        public int ParentId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
        public string AvatarUrl { get; set; } = string.Empty;
        public string LinkType { get; set; } = string.Empty;
        public DateTime? LinkedAt { get; set; }

        public static Expression<Func<ParentStudentLink, LinkedParentResponse>> GetSelection() =>
            link => new LinkedParentResponse
            {
                LinkId = link.Id,
                ParentId = link.ParentId,
                UserName = link.Parent.UserName!,
                DisplayName = link.Parent.DisplayName,
                AvatarUrl = link.Parent.AvatarUrl,
                LinkType = link.LinkType.ToString(),
                LinkedAt = link.LinkedAt,
            };
    }

    public sealed class ManagedChildResponse
    {
        public int LinkId { get; set; }
        public int StudentId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
    }
}
