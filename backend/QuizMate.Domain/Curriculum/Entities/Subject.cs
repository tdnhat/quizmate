using QuizMate.Domain.Common;

namespace QuizMate.Domain.Curriculum.Entities
{
    public partial class Subject : FullAuditEntity, IAggregateRoot
    {
        public const int NameMaxLength = 120;
        public const int SlugMaxLength = 120;
        public const int DescriptionMaxLength = 500;
        public const int IconMaxLength = 64;
        public const int ColorPresetMaxLength = 32;

        protected Subject()
        {
        }

        public int GradeId { get; private set; }
        public string Name { get; private set; } = string.Empty;
        public string Slug { get; private set; } = string.Empty;
        public string? Description { get; private set; }
        public string? Icon { get; private set; }
        public string ColorPreset { get; private set; } = "default";
        public int DisplayOrder { get; private set; }
        public bool IsFeatured { get; private set; }
        public bool IsActive { get; private set; } = true;

        public virtual Grade Grade { get; protected set; } = null!;
        public virtual List<Topic> Topics { get; protected set; } = [];
    }
}
