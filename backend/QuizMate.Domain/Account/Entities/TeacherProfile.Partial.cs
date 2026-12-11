using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Account.Entities
{
    public partial class TeacherProfile
    {
        public static TeacherProfile Create(int userId
            , string? bio = null
            , string? specialization = null
            , string? organizationName = null)
        {
            if (userId <= 0)
            {
                throw new BadRequestException("A valid user is required.");
            }

            var profile = new TeacherProfile { UserId = userId };
            profile.Update(bio, specialization, organizationName);
            return profile;
        }

        public void Update(string? bio, string? specialization, string? organizationName)
        {
            var normalizedBio = string.IsNullOrWhiteSpace(bio) ? null : bio.Trim();
            if (normalizedBio?.Length > BioMaxLength)
            {
                throw new BadRequestException($"Bio must not exceed {BioMaxLength} characters.");
            }

            var normalizedSpecialization = string.IsNullOrWhiteSpace(specialization) ? null : specialization.Trim();
            if (normalizedSpecialization?.Length > SpecializationMaxLength)
            {
                throw new BadRequestException($"Specialization must not exceed {SpecializationMaxLength} characters.");
            }

            var normalizedOrganization = string.IsNullOrWhiteSpace(organizationName) ? null : organizationName.Trim();
            if (normalizedOrganization?.Length > OrganizationNameMaxLength)
            {
                throw new BadRequestException($"Organization name must not exceed {OrganizationNameMaxLength} characters.");
            }

            Bio = normalizedBio;
            Specialization = normalizedSpecialization;
            OrganizationName = normalizedOrganization;
        }
    }
}
