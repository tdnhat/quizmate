using System.Linq.Expressions;
using QuizMate.Domain.Curriculum.Entities;
using CurriculumEntity = QuizMate.Domain.Curriculum.Entities.Curriculum;

namespace QuizMate.Contracts.Curriculum.Responses
{
    public sealed class CurriculumResponse
    {
        public int Id { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string? CountryCode { get; set; }
        public string? Description { get; set; }
        public int DisplayOrder { get; set; }
        public bool IsActive { get; set; }
        public int GradeCount { get; set; }
        public DateTime CreatedAt { get; set; }

        public static Expression<Func<CurriculumEntity, CurriculumResponse>> GetSelection() =>
            curriculum => new CurriculumResponse
            {
                Id = curriculum.Id,
                Code = curriculum.Code,
                Name = curriculum.Name,
                CountryCode = curriculum.CountryCode,
                Description = curriculum.Description,
                DisplayOrder = curriculum.DisplayOrder,
                IsActive = curriculum.IsActive,
                GradeCount = curriculum.Grades.Count(grade => grade.IsActive),
                CreatedAt = curriculum.CreatedAt,
            };
    }

    public sealed class GradeResponse
    {
        public int Id { get; set; }
        public int CurriculumId { get; set; }
        public string CurriculumCode { get; set; } = string.Empty;
        public string EducationStage { get; set; } = string.Empty;
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public int DisplayOrder { get; set; }
        public bool IsActive { get; set; }
        public int SubjectCount { get; set; }
        public DateTime CreatedAt { get; set; }

        public static Expression<Func<Grade, GradeResponse>> GetSelection() =>
            grade => new GradeResponse
            {
                Id = grade.Id,
                CurriculumId = grade.CurriculumId,
                CurriculumCode = grade.Curriculum.Code,
                EducationStage = grade.EducationStage.ToString(),
                Code = grade.Code,
                Name = grade.Name,
                Slug = grade.Slug,
                DisplayOrder = grade.DisplayOrder,
                IsActive = grade.IsActive,
                SubjectCount = grade.Subjects.Count(subject => subject.IsActive),
                CreatedAt = grade.CreatedAt,
            };
    }

    public sealed class SubjectResponse
    {
        public int? PublicQuizCount { get; set; }

        public SubjectResponse WithPublicQuizCount(int count)
        {
            var copy = (SubjectResponse)MemberwiseClone();
            copy.PublicQuizCount = count;
            return copy;
        }

        public int Id { get; set; }
        public int GradeId { get; set; }
        public string GradeName { get; set; } = string.Empty;
        public int CurriculumId { get; set; }
        public string EducationStage { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? Icon { get; set; }
        public string ColorPreset { get; set; } = string.Empty;
        public int DisplayOrder { get; set; }
        public bool IsFeatured { get; set; }
        public bool IsActive { get; set; }
        public int TopicCount { get; set; }
        public DateTime CreatedAt { get; set; }

        public static Expression<Func<Subject, SubjectResponse>> GetSelection() =>
            subject => new SubjectResponse
            {
                Id = subject.Id,
                GradeId = subject.GradeId,
                GradeName = subject.Grade.Name,
                CurriculumId = subject.Grade.CurriculumId,
                EducationStage = subject.Grade.EducationStage.ToString(),
                Name = subject.Name,
                Slug = subject.Slug,
                Description = subject.Description,
                Icon = subject.Icon,
                ColorPreset = subject.ColorPreset,
                DisplayOrder = subject.DisplayOrder,
                IsFeatured = subject.IsFeatured,
                IsActive = subject.IsActive,
                TopicCount = subject.Topics.Count(topic => topic.IsActive && topic.IsOfficial),
                CreatedAt = subject.CreatedAt,
            };
    }

    public sealed class TopicResponse
    {
        public int Id { get; set; }
        public int SubjectId { get; set; }
        public int? ParentTopicId { get; set; }
        public string? ParentTopicName { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string? Description { get; set; }
        public bool IsOfficial { get; set; }
        public int? OwnerId { get; set; }
        public int DisplayOrder { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }

        public static Expression<Func<Topic, TopicResponse>> GetSelection() =>
            topic => new TopicResponse
            {
                Id = topic.Id,
                SubjectId = topic.SubjectId,
                ParentTopicId = topic.ParentTopicId,
                ParentTopicName = topic.ParentTopic != null ? topic.ParentTopic.Name : null,
                Name = topic.Name,
                Slug = topic.Slug,
                Description = topic.Description,
                IsOfficial = topic.IsOfficial,
                OwnerId = topic.OwnerId,
                DisplayOrder = topic.DisplayOrder,
                IsActive = topic.IsActive,
                CreatedAt = topic.CreatedAt,
            };
    }

    public sealed class ToggleActiveCurriculumItemResponse
    {
        public int Id { get; set; }
        public bool IsActive { get; set; }
    }
}
