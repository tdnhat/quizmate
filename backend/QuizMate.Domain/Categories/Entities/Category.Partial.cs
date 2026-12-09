using QuizMate.Domain.Helpers;

namespace QuizMate.Domain.Categories.Entities
{
    public partial class Category
    {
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
