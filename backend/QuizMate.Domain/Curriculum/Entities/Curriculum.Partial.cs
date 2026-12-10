using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Curriculum.Entities
{
    public partial class Curriculum
    {
        public static Curriculum Create(string code
            , string name
            , string? countryCode = null
            , string? description = null
            , int displayOrder = 0)
        {
            var curriculum = new Curriculum();
            curriculum.Update(code, name, countryCode, description, displayOrder);
            return curriculum;
        }

        public void Update(string code
            , string name
            , string? countryCode = null
            , string? description = null
            , int displayOrder = 0)
        {
            var normalizedCode = (code?.Trim() ?? string.Empty).ToUpperInvariant();
            if (normalizedCode.Length is 0 or > CodeMaxLength)
            {
                throw new BadRequestException($"A curriculum code must have 1 to {CodeMaxLength} characters.");
            }

            var normalizedName = name?.Trim() ?? string.Empty;
            if (normalizedName.Length is 0 or > NameMaxLength)
            {
                throw new BadRequestException($"A curriculum name must have 1 to {NameMaxLength} characters.");
            }

            var normalizedCountryCode = string.IsNullOrWhiteSpace(countryCode)
                ? null
                : countryCode.Trim().ToUpperInvariant();
            if (normalizedCountryCode != null && normalizedCountryCode.Length != CountryCodeMaxLength)
            {
                throw new BadRequestException($"A country code must be {CountryCodeMaxLength} ISO characters.");
            }

            var normalizedDescription = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
            if (normalizedDescription?.Length > DescriptionMaxLength)
            {
                throw new BadRequestException($"A curriculum description must not exceed {DescriptionMaxLength} characters.");
            }

            if (displayOrder < 0)
            {
                throw new BadRequestException("Display order cannot be negative.");
            }

            Code = normalizedCode;
            Name = normalizedName;
            CountryCode = normalizedCountryCode;
            Description = normalizedDescription;
            DisplayOrder = displayOrder;
        }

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
