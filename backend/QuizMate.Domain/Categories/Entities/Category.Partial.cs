using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Helpers;

namespace QuizMate.Domain.Categories.Entities
{
    public partial class Category
    {
        public static Category Create(string name
            , string? description
            , string? image
            , string? colorPreset
            , int? parentCategoryId = null
            , string? icon = null
            , int displayOrder = 0)
        {
            var category = new Category();
            category.Update(name, description, image, colorPreset, parentCategoryId, icon, displayOrder);
            return category;
        }

        public void Update(string name
            , string? description
            , string? image
            , string? colorPreset
            , int? parentCategoryId = null
            , string? icon = null
            , int displayOrder = 0)
        {
            var normalizedName = name?.Trim() ?? string.Empty;
            if (normalizedName.Length is 0 or > NameMaxLength)
            {
                throw new BadRequestException($"A category name must have 1 to {NameMaxLength} characters.");
            }

            var slug = SlugHelper.GenerateSlug(normalizedName);
            if (slug.Trim('-').Length == 0)
            {
                throw new BadRequestException("A category name must contain a letter or a digit.");
            }

            if (description?.Length > DescriptionMaxLength)
            {
                throw new BadRequestException($"A category description must not exceed {DescriptionMaxLength} characters.");
            }

            var normalizedIcon = icon?.Trim();
            if (normalizedIcon?.Length > IconMaxLength)
            {
                throw new BadRequestException($"A category icon must not exceed {IconMaxLength} characters.");
            }

            if (displayOrder < 0)
            {
                throw new BadRequestException("Display order cannot be negative.");
            }

            Name = normalizedName;
            Slug = slug;
            Description = description ?? string.Empty;
            Image = image ?? string.Empty;
            ColorPreset = string.IsNullOrWhiteSpace(colorPreset) ? ColorHelper.GetRandomColorPreset() : colorPreset;
            ParentCategoryId = parentCategoryId;
            Icon = string.IsNullOrEmpty(normalizedIcon) ? null : normalizedIcon;
            DisplayOrder = displayOrder;
        }

        public void EnsureValidParent(Category? parent)
        {
            if (parent == null)
            {
                return;
            }

            if (Id != 0 && parent.Id == Id)
            {
                throw new BadRequestException("A category cannot be its own parent.");
            }

            if (parent.ParentCategoryId.HasValue)
            {
                throw new BadRequestException("Categories support at most two levels (parent and subcategory).");
            }
        }

        public void ToggleFeatured() => IsFeatured = !IsFeatured;

        public void ToggleActive() => IsActive = !IsActive;

        public void SetActive(bool isActive) => IsActive = isActive;

        public void UpdateDisplayOrder(int displayOrder)
        {
            if (displayOrder < 0)
            {
                throw new BadRequestException("Display order cannot be negative.");
            }

            DisplayOrder = displayOrder;
        }
    }
}
