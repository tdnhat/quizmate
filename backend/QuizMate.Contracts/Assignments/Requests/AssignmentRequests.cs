using System.ComponentModel.DataAnnotations;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.Assignments.Requests
{
    public sealed class CreateAssignmentRequest
    {
        [Range(1, int.MaxValue)]
        public int QuizId { get; set; }

        [Required]
        [StringLength(Assignment.TitleMaxLength, MinimumLength = 1)]
        public string Title { get; set; } = string.Empty;

        [StringLength(Assignment.InstructionsMaxLength)]
        public string? Instructions { get; set; }

        public AssignmentTargetType TargetType { get; set; } = AssignmentTargetType.WholeClass;

        [Range(1, int.MaxValue)]
        public int? TargetGroupId { get; set; }

        public List<int> TargetStudentIds { get; set; } = [];

        public AssignmentMode Mode { get; set; } = AssignmentMode.Practice;

        public DateTime? StartAt { get; set; }

        public DateTime? DueAt { get; set; }

        [Range(1, int.MaxValue)]
        public int? MaxAttempts { get; set; }

        public bool ShuffleQuestions { get; set; }

        public bool ShuffleAnswers { get; set; }

        public bool ShowCorrectAnswersAfterDue { get; set; } = true;
    }

    public sealed class UpdateAssignmentRequest
    {
        [Required]
        [StringLength(Assignment.TitleMaxLength, MinimumLength = 1)]
        public string Title { get; set; } = string.Empty;

        [StringLength(Assignment.InstructionsMaxLength)]
        public string? Instructions { get; set; }

        public AssignmentTargetType TargetType { get; set; } = AssignmentTargetType.WholeClass;

        [Range(1, int.MaxValue)]
        public int? TargetGroupId { get; set; }

        public List<int> TargetStudentIds { get; set; } = [];

        public AssignmentMode Mode { get; set; } = AssignmentMode.Practice;

        public DateTime? StartAt { get; set; }

        public DateTime? DueAt { get; set; }

        [Range(1, int.MaxValue)]
        public int? MaxAttempts { get; set; }

        public bool ShuffleQuestions { get; set; }

        public bool ShuffleAnswers { get; set; }

        public bool ShowCorrectAnswersAfterDue { get; set; } = true;
    }

    public sealed class ListMyAssignmentsRequest : ListAssignmentsRequest
    {
        public bool Upcoming { get; set; }
    }

    public class ListAssignmentsRequest : PagingRequest
    {
        public string? Search { get; set; }
        public AssignmentStatus? Status { get; set; }
        public AssignmentMode? Mode { get; set; }
    }
}
