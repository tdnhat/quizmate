using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Categories.Entities
{
    public partial class Category : AuditEntity, IAggregateRoot
    {
        public const int NameMaxLength = 100;
        public const int DescriptionMaxLength = 1000;
        public const int IconMaxLength = 100;

        protected Category()
        {
        }

        public string Name { get; private set; } = string.Empty;
        public string? Description { get; private set; }
        public string Slug { get; private set; } = string.Empty;
        public string ColorPreset { get; private set; } = string.Empty;
        public string? Image { get; private set; }
        public string? Icon { get; private set; }
        public int? ParentCategoryId { get; private set; }
        public int DisplayOrder { get; private set; }
        public bool IsFeatured { get; private set; }
        public bool IsActive { get; private set; } = true;

        public virtual Category? ParentCategory { get; protected set; }
        public virtual List<Category> SubCategories { get; protected set; } = [];
        public virtual List<Quiz> Quizzes { get; protected set; } = [];
        public virtual List<Quiz> DraftQuizzes { get; protected set; } = [];
    }
}
