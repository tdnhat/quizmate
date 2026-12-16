using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Account.Entities
{
    public partial class StudentProfile : FullAuditEntity, IAggregateRoot
    {
        public const int LearningGoalMaxLength = 250;

        protected StudentProfile()
        {
        }

        public int UserId { get; private set; }
        public EducationStage? EducationStage { get; private set; }
        public int? CurriculumId { get; private set; }
        public int? GradeId { get; private set; }
        public int[]? FavoriteSubjectIds { get; private set; }
        public bool OnboardingDismissed { get; private set; }
        public string? LearningGoal { get; private set; }

        public virtual AppUser User { get; protected set; } = null!;
        public virtual Curriculum.Entities.Curriculum? Curriculum { get; protected set; }
        public virtual Grade? Grade { get; protected set; }
    }
}
