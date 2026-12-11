using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Helpers;

namespace QuizMate.Domain.Curriculum.Entities
{
    public partial class Grade
    {
        public static Grade Create(int curriculumId
            , EducationStage educationStage
            , string code
            , string name
            , int displayOrder = 0)
        {
            var grade = new Grade();
            grade.Update(curriculumId, educationStage, code, name, displayOrder);
            return grade;
        }

        public void Update(int curriculumId
            , EducationStage educationStage
            , string code
            , string name
            , int displayOrder = 0)
        {
            if (curriculumId <= 0)
            {
                throw new BadRequestException("A valid curriculum is required.");
            }

            if (!Enum.IsDefined(educationStage))
            {
                throw new BadRequestException("A valid education stage is required.");
            }

            var normalizedCode = (code?.Trim() ?? string.Empty).ToUpperInvariant();
            if (normalizedCode.Length is 0 or > CodeMaxLength)
            {
                throw new BadRequestException($"A grade code must have 1 to {CodeMaxLength} characters.");
            }

            var normalizedName = name?.Trim() ?? string.Empty;
            if (normalizedName.Length is 0 or > NameMaxLength)
            {
                throw new BadRequestException($"A grade name must have 1 to {NameMaxLength} characters.");
            }

            var slug = SlugProvider.GenerateSlug(normalizedName);
            if (slug.Trim('-').Length == 0)
            {
                throw new BadRequestException("A grade name must contain a letter or a digit.");
            }

            if (slug.Length > SlugMaxLength)
            {
                slug = slug[..SlugMaxLength].TrimEnd('-');
            }

            if (displayOrder < 0)
            {
                throw new BadRequestException("Display order cannot be negative.");
            }

            CurriculumId = curriculumId;
            EducationStage = educationStage;
            Code = normalizedCode;
            Name = normalizedName;
            Slug = slug;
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
