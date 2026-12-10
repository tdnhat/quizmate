using QuizMate.Domain.Common;

namespace QuizMate.Domain.Curriculum.Entities
{
    public partial class Curriculum : FullAuditEntity, IAggregateRoot
    {
        public const int CodeMaxLength = 32;
        public const int NameMaxLength = 120;
        public const int CountryCodeMaxLength = 2;
        public const int DescriptionMaxLength = 500;

        protected Curriculum()
        {
        }

        public string Code { get; private set; } = string.Empty;
        public string Name { get; private set; } = string.Empty;
        public string? CountryCode { get; private set; }
        public string? Description { get; private set; }
        public int DisplayOrder { get; private set; }
        public bool IsActive { get; private set; } = true;

        public virtual List<Grade> Grades { get; protected set; } = [];
    }
}
