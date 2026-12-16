using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Account.Entities
{
    public partial class StudentProfile
    {
        public static StudentProfile Create(int userId
            , EducationStage? educationStage = null
            , int? curriculumId = null
            , int? gradeId = null
            , string? learningGoal = null)
        {
            if (userId <= 0)
            {
                throw new BadRequestException("A valid user is required.");
            }

            var profile = new StudentProfile { UserId = userId };
            profile.Update(educationStage, curriculumId, gradeId, learningGoal);
            return profile;
        }

        public void SetPreferences(int[]? favoriteSubjectIds, bool? onboardingDismissed)
        {
            if (favoriteSubjectIds != null)
            {
                FavoriteSubjectIds = favoriteSubjectIds.Distinct().ToArray();
            }

            OnboardingDismissed = onboardingDismissed ?? OnboardingDismissed;
        }

        public void Update(EducationStage? educationStage
            , int? curriculumId
            , int? gradeId
            , string? learningGoal)
        {
            if (educationStage.HasValue && !Enum.IsDefined(educationStage.Value))
            {
                throw new BadRequestException("Invalid education stage.");
            }

            var normalizedGoal = string.IsNullOrWhiteSpace(learningGoal) ? null : learningGoal.Trim();
            if (normalizedGoal?.Length > LearningGoalMaxLength)
            {
                throw new BadRequestException($"Learning goal must not exceed {LearningGoalMaxLength} characters.");
            }

            EducationStage = educationStage;
            CurriculumId = curriculumId;
            if (GradeId != gradeId)
            {
                FavoriteSubjectIds = null;
            }

            GradeId = gradeId;
            LearningGoal = normalizedGoal;
        }
    }
}
