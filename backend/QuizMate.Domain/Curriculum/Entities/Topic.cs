using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Curriculum.Entities
{
    public partial class Topic : FullAuditEntity, IAggregateRoot
    {
        public const int NameMaxLength = 150;
        public const int SlugMaxLength = 150;
        public const int DescriptionMaxLength = 500;

        protected Topic()
        {
        }

        public int SubjectId { get; private set; }
        public int? ParentTopicId { get; private set; }
        public string Name { get; private set; } = string.Empty;
        public string Slug { get; private set; } = string.Empty;
        public string? Description { get; private set; }
        public bool IsOfficial { get; private set; }
        public int? OwnerId { get; private set; }
        public int DisplayOrder { get; private set; }
        public bool IsActive { get; private set; } = true;

        public virtual Subject Subject { get; protected set; } = null!;
        public virtual Topic? ParentTopic { get; protected set; }
        public virtual List<Topic> SubTopics { get; protected set; } = [];
        public virtual AppUser? Owner { get; protected set; }
    }
}
