using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Categories.Entities
{
    /// <summary>A subject that groups quizzes. Only administrators change categories.</summary>
    public partial class Category : AuditEntity, IAggregateRoot
    {
        // EF Core and lazy-loading proxies materialize entities through this constructor.
        protected Category()
        {
        }

        public const int NameMaxLength = 100;
        public const int DescriptionMaxLength = 1000;

        public string Name { get; private set; } = string.Empty;
        public string? Description { get; private set; }
        public string Slug { get; private set; } = string.Empty;
        public string ColorPreset { get; private set; } = string.Empty;
        public string? Image { get; private set; }
        public bool IsFeatured { get; private set; } = false;

        public virtual List<Quiz> Quizzes { get; protected set; } = new List<Quiz>();
    }
}
