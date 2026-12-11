using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Classrooms.Entities
{
    public partial class Classroom
    {
        public static Classroom Create(int teacherId
            , string name
            , string? description
            , EducationStage educationStage
            , int? curriculumId
            , int? gradeId
            , int? subjectId
            , string joinCode
            , bool requireApproval)
        {
            if (teacherId <= 0)
            {
                throw new BadRequestException("A valid teacher is required.");
            }

            var classroom = new Classroom
            {
                TeacherId = teacherId,
                IsArchived = false,
            };
            classroom.Update(name, description, educationStage, curriculumId, gradeId, subjectId, requireApproval);
            classroom.RegenerateJoinCode(joinCode);
            return classroom;
        }

        public void Update(string name
            , string? description
            , EducationStage educationStage
            , int? curriculumId
            , int? gradeId
            , int? subjectId
            , bool requireApproval)
        {
            var normalizedName = name?.Trim() ?? string.Empty;
            if (normalizedName.Length is 0 or > NameMaxLength)
            {
                throw new BadRequestException($"A classroom name must have 1 to {NameMaxLength} characters.");
            }

            var normalizedDescription = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
            if (normalizedDescription?.Length > DescriptionMaxLength)
            {
                throw new BadRequestException($"A classroom description must not exceed {DescriptionMaxLength} characters.");
            }

            if (!Enum.IsDefined(educationStage))
            {
                throw new BadRequestException("A valid education stage is required.");
            }

            Name = normalizedName;
            Description = normalizedDescription;
            EducationStage = educationStage;
            CurriculumId = curriculumId;
            GradeId = gradeId;
            SubjectId = subjectId;
            RequireApproval = requireApproval;
        }

        public void RegenerateJoinCode(string newJoinCode)
        {
            var normalized = (newJoinCode?.Trim() ?? string.Empty).ToUpperInvariant();
            if (normalized.Length is 0 or > JoinCodeMaxLength)
            {
                throw new BadRequestException("A valid join code is required.");
            }

            JoinCode = normalized;
        }

        public void Archive() => IsArchived = true;

        public void Reactivate() => IsArchived = false;

        public bool IsOwnedBy(int userId) => TeacherId == userId;
    }
}
