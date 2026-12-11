using System.ComponentModel.DataAnnotations;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.Classrooms.Requests
{
    public sealed class CreateClassroomRequest
    {
        [Required]
        [StringLength(Classroom.NameMaxLength, MinimumLength = 1)]
        public string Name { get; set; } = string.Empty;

        [StringLength(Classroom.DescriptionMaxLength)]
        public string? Description { get; set; }

        [Required]
        public EducationStage EducationStage { get; set; } = EducationStage.UpperSecondary;

        [Range(1, int.MaxValue)]
        public int? CurriculumId { get; set; }

        [Range(1, int.MaxValue)]
        public int? GradeId { get; set; }

        [Range(1, int.MaxValue)]
        public int? SubjectId { get; set; }

        public bool RequireApproval { get; set; }
    }

    public sealed class UpdateClassroomRequest
    {
        [Required]
        [StringLength(Classroom.NameMaxLength, MinimumLength = 1)]
        public string Name { get; set; } = string.Empty;

        [StringLength(Classroom.DescriptionMaxLength)]
        public string? Description { get; set; }

        [Required]
        public EducationStage EducationStage { get; set; } = EducationStage.UpperSecondary;

        [Range(1, int.MaxValue)]
        public int? CurriculumId { get; set; }

        [Range(1, int.MaxValue)]
        public int? GradeId { get; set; }

        [Range(1, int.MaxValue)]
        public int? SubjectId { get; set; }

        public bool RequireApproval { get; set; }
    }

    public sealed class ListClassroomsRequest : PagingRequest
    {
        public string? Search { get; set; }
        public EducationStage? EducationStage { get; set; }
        public int? SubjectId { get; set; }
        public bool IncludeArchived { get; set; }
    }

    public sealed class JoinClassroomRequest
    {
        [Required]
        [StringLength(Classroom.JoinCodeMaxLength, MinimumLength = 4)]
        public string JoinCode { get; set; } = string.Empty;
    }

    public sealed class CreateClassroomGroupRequest
    {
        [Required]
        [StringLength(ClassroomGroup.NameMaxLength, MinimumLength = 1)]
        public string Name { get; set; } = string.Empty;

        [StringLength(ClassroomGroup.DescriptionMaxLength)]
        public string? Description { get; set; }

        public List<int> StudentIds { get; set; } = [];
    }

    public sealed class UpdateClassroomGroupRequest
    {
        [Required]
        [StringLength(ClassroomGroup.NameMaxLength, MinimumLength = 1)]
        public string Name { get; set; } = string.Empty;

        [StringLength(ClassroomGroup.DescriptionMaxLength)]
        public string? Description { get; set; }
    }

    public sealed class SetClassroomGroupMembersRequest
    {
        [Required]
        public List<int> StudentIds { get; set; } = [];
    }
}
