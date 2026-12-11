using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Curriculum.Entities
{
    public partial class Grade : FullAuditEntity, IAggregateRoot
    {
        public const int CodeMaxLength = 32;
        public const int NameMaxLength = 120;
        public const int SlugMaxLength = 120;

        protected Grade()
        {
        }

        public int CurriculumId { get; private set; }
        public EducationStage EducationStage { get; private set; }
        public string Code { get; private set; } = string.Empty;
        public string Name { get; private set; } = string.Empty;
        public string Slug { get; private set; } = string.Empty;
        public int DisplayOrder { get; private set; }
        public bool IsActive { get; private set; } = true;

        public virtual Curriculum Curriculum { get; protected set; } = null!;
        public virtual List<Subject> Subjects { get; protected set; } = [];
    }
}
