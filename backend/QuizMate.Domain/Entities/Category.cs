using QuizMate.Domain.Common;
using QuizMate.Domain.Helpers;

namespace QuizMate.Domain.Entities
{
    public class Category : IAuditableEntity
    {
        public int Id { get; set; }
        public string Name { get; private set; } = string.Empty;
        public string? Description { get; private set; }
        public string Slug { get; private set; } = string.Empty;
        public string ColorPreset { get; private set; } = string.Empty;
        public string? Image { get; private set; }
        public List<Quiz> Quizzes { get; set; } = new List<Quiz>();
        public bool IsFeatured { get; private set; } = false;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public int QuizCount { get; set; } = 0;

        /// <summary>A new category; a missing color preset gets a random one.</summary>
        public static Category Create(string name, string? description, string? image, string? colorPreset)
        {
            var category = new Category();
            category.Update(name, description, image, colorPreset);
            return category;
        }

        /// <summary>Replaces the editable fields and regenerates the slug from the name.</summary>
        public void Update(string name, string? description, string? image, string? colorPreset)
        {
            Name = name;
            Slug = SlugHelper.GenerateSlug(name);
            Description = description ?? string.Empty;
            Image = image ?? string.Empty;
            ColorPreset = colorPreset ?? ColorHelper.GetRandomColorPreset();
        }

        public void ToggleFeatured() => IsFeatured = !IsFeatured;
    }
}
