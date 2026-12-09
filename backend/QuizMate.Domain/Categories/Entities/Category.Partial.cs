using QuizMate.Domain.Exceptions;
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
            var normalizedName = name?.Trim() ?? string.Empty;
            if (normalizedName.Length is 0 or > NameMaxLength)
            {
                throw new BadRequestException($"A category name must have 1 to {NameMaxLength} characters.");
            }

            // The slug addresses the category in GET /api/categories/slug/{slug}, so it must not be empty
            var slug = SlugHelper.GenerateSlug(normalizedName);
            if (slug.Trim('-').Length == 0)
            {
                throw new BadRequestException("A category name must contain a letter or a digit.");
            }

            if (description?.Length > DescriptionMaxLength)
            {
                throw new BadRequestException($"A category description must not exceed {DescriptionMaxLength} characters.");
            }

            Name = normalizedName;
            Slug = slug;
            Description = description ?? string.Empty;
            Image = image ?? string.Empty;
            ColorPreset = colorPreset ?? ColorHelper.GetRandomColorPreset();
        }

        public void ToggleFeatured() => IsFeatured = !IsFeatured;
    }
}
