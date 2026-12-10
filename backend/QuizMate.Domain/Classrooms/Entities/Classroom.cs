using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Enums;
using CurriculumEntity = QuizMate.Domain.Curriculum.Entities.Curriculum;

namespace QuizMate.Domain.Classrooms.Entities
{
    public partial class Classroom : FullAuditEntity, IAggregateRoot
    {
        public const int NameMaxLength = 150;
        public const int DescriptionMaxLength = 1000;
        public const int JoinCodeMaxLength = 12;

        protected Classroom()
        {
        }

        public int TeacherId { get; private set; }
        public string Name { get; private set; } = string.Empty;
        public string? Description { get; private set; }
        public EducationStage EducationStage { get; private set; } = EducationStage.UpperSecondary;
        public int? CurriculumId { get; private set; }
        public int? GradeId { get; private set; }
        public int? SubjectId { get; private set; }
        public string JoinCode { get; private set; } = string.Empty;
        public bool RequireApproval { get; private set; }
        public bool IsArchived { get; private set; }

        public virtual AppUser Teacher { get; protected set; } = null!;
        public virtual CurriculumEntity? Curriculum { get; protected set; }
        public virtual Grade? Grade { get; protected set; }
        public virtual Subject? Subject { get; protected set; }
        public virtual List<ClassroomMember> Members { get; protected set; } = [];
        public virtual List<ClassroomGroup> Groups { get; protected set; } = [];
    }
}
