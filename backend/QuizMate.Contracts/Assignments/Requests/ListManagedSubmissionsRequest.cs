using System.ComponentModel.DataAnnotations;
using QuizMate.Contracts.Common;

namespace QuizMate.Contracts.Assignments.Requests
{
    public sealed class ListManagedSubmissionsRequest : PagingRequest
    {
        [Range(1, int.MaxValue)]
        public int? ClassroomId { get; set; }
        [Range(1, int.MaxValue)]
        public int? AssignmentId { get; set; }
        [MaxLength(200)]
        public string? Classroom { get; set; }
        [MaxLength(200)]
        public string? Assignment { get; set; }
        [MaxLength(200)]
        public string? Student { get; set; }
        [RegularExpression("^(Submitted|Late|NotStarted|Overdue)$")]
        public string? Status { get; set; }
    }
}
