using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Helpers;

namespace QuizMate.Domain.Curriculum.Entities
{
    public partial class Topic
    {
        public static Topic CreateOfficial(int subjectId
            , string name
            , string? description = null
            , int? parentTopicId = null
            , int displayOrder = 0)
        {
            var topic = new Topic
            {
                IsOfficial = true,
                OwnerId = null,
            };
            topic.Update(subjectId, name, description, parentTopicId, displayOrder);
            return topic;
        }

        public static Topic CreateCustom(int ownerId
            , int subjectId
            , string name
            , string? description = null
            , int? parentTopicId = null
            , int displayOrder = 0)
        {
            if (ownerId <= 0)
            {
                throw new BadRequestException("A valid owner is required for a custom topic.");
            }

            var topic = new Topic
            {
                IsOfficial = false,
                OwnerId = ownerId,
            };
            topic.Update(subjectId, name, description, parentTopicId, displayOrder);
            return topic;
        }

        public void Update(int subjectId
            , string name
            , string? description = null
            , int? parentTopicId = null
            , int displayOrder = 0)
        {
            if (subjectId <= 0)
            {
                throw new BadRequestException("A valid subject is required.");
            }

            var normalizedName = name?.Trim() ?? string.Empty;
            if (normalizedName.Length is 0 or > NameMaxLength)
            {
                throw new BadRequestException($"A topic name must have 1 to {NameMaxLength} characters.");
            }

            var slug = SlugProvider.GenerateSlug(normalizedName);
            if (slug.Trim('-').Length == 0)
            {
                throw new BadRequestException("A topic name must contain a letter or a digit.");
            }

            if (slug.Length > SlugMaxLength)
            {
                slug = slug[..SlugMaxLength].TrimEnd('-');
            }

            var normalizedDescription = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
            if (normalizedDescription?.Length > DescriptionMaxLength)
            {
                throw new BadRequestException($"A topic description must not exceed {DescriptionMaxLength} characters.");
            }

            if (displayOrder < 0)
            {
                throw new BadRequestException("Display order cannot be negative.");
            }

            SubjectId = subjectId;
            ParentTopicId = parentTopicId;
            Name = normalizedName;
            Slug = slug;
            Description = normalizedDescription;
            DisplayOrder = displayOrder;
        }

        public void EnsureValidParent(Topic? parent)
        {
            if (parent == null)
            {
                return;
            }

            if (Id != 0 && parent.Id == Id)
            {
                throw new BadRequestException("A topic cannot be its own parent.");
            }

            if (parent.SubjectId != SubjectId)
            {
                throw new BadRequestException("Parent topic must belong to the same subject.");
            }

            if (IsOfficial && !parent.IsOfficial)
            {
                throw new BadRequestException("An official topic cannot have a custom topic as its parent.");
            }

            if (!IsOfficial && !parent.IsOfficial && parent.OwnerId != OwnerId)
            {
                throw new ForbiddenException("A custom topic can only be nested under an official topic or your own custom topic.");
            }
        }

        public bool IsOwnedBy(int userId) => !IsOfficial && OwnerId == userId;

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
