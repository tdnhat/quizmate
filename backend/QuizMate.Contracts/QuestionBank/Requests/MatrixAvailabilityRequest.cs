using System.ComponentModel.DataAnnotations;
using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.QuestionBank.Requests
{
    public sealed class MatrixAvailabilityRequest
    {
        [Range(1, int.MaxValue)]
        public int SubjectId { get; set; }

        public string? Scope { get; set; }

        public QuestionType? QuestionType { get; set; }

        public List<int>? TopicIds { get; set; }
    }
}
