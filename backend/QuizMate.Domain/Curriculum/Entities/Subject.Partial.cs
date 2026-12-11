using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Helpers;

namespace QuizMate.Domain.Curriculum.Entities
{
    public partial class Subject
    {
        public static Subject Create(int gradeId
            , string name
            , string? description = null
            , string? icon = null
            , string? colorPreset = null
            , int displayOrder = 0)
        {
            var subject = new Subject();
            subject.Update(gradeId, name, description, icon, colorPreset, displayOrder);
            return subject;
        }

        public void Update(int gradeId
            , string name
            , string? description = null
            , string? icon = null
            , string? colorPreset = null
            , int displayOrder = 0)
        {
            if (gradeId <= 0)
            {
                throw new BadRequestException("A valid grade is required.");
            }

            var normalizedName = name?.Trim() ?? string.Empty;
            if (normalizedName.Length is 0 or > NameMaxLength)
            {
                throw new BadRequestException($"A subject name must have 1 to {NameMaxLength} characters.");
            }

            var slug = SlugProvider.GenerateSlug(normalizedName);
            if (slug.Trim('-').Length == 0)
            {
                throw new BadRequestException("A subject name must contain a letter or a digit.");
            }

            if (slug.Length > SlugMaxLength)
            {
                slug = slug[..SlugMaxLength].TrimEnd('-');
            }

            var normalizedDescription = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
            if (normalizedDescription?.Length > DescriptionMaxLength)
            {
                throw new BadRequestException($"A subject description must not exceed {DescriptionMaxLength} characters.");
            }

            var normalizedIcon = string.IsNullOrWhiteSpace(icon) ? null : icon.Trim();
            if (normalizedIcon?.Length > IconMaxLength)
            {
                throw new BadRequestException($"A subject icon must not exceed {IconMaxLength} characters.");
            }

            var resolvedColorPreset = string.IsNullOrWhiteSpace(colorPreset)
                ? ColorPresets.GetRandomColorPreset()
                : colorPreset.Trim();
            if (resolvedColorPreset.Length > ColorPresetMaxLength)
            {
                throw new BadRequestException($"A color preset must not exceed {ColorPresetMaxLength} characters.");
            }

            if (displayOrder < 0)
            {
                throw new BadRequestException("Display order cannot be negative.");
            }

            GradeId = gradeId;
            Name = normalizedName;
            Slug = slug;
            Description = normalizedDescription;
            Icon = normalizedIcon;
            ColorPreset = resolvedColorPreset;
            DisplayOrder = displayOrder;
        }

        public void ToggleFeatured() => IsFeatured = !IsFeatured;

        public void ToggleActive() => IsActive = !IsActive;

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
