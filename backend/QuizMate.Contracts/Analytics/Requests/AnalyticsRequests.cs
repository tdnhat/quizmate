using System.ComponentModel.DataAnnotations;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.Analytics.Requests
{
    public sealed class CheckMistakeRequest
    {
        [Range(1, int.MaxValue)]
        public int EntryId { get; set; }

        [Range(1, int.MaxValue)]
        public int WrongCount { get; set; }

        [Required]
        public QuizMate.Contracts.Results.Requests.SubmitResultAnswerRequest Answer { get; set; } = null!;
    }

    public sealed class ListMistakesRequest : PagingRequest
    {
        public int? SubjectId { get; set; }
        public int? TopicId { get; set; }
        public bool IncludeResolved { get; set; }
    }

    public sealed class CreateSmartPracticeRequest
    {
        [Range(1, int.MaxValue)]
        public int SubjectId { get; set; }

        [Range(1, 30)]
        public int QuestionCount { get; set; } = 10;

        public bool PrioritizeMistakes { get; set; } = true;
    }

    public sealed class CreateRemedialAssignmentRequest
    {
        [Range(1, int.MaxValue)]
        public int TopicId { get; set; }

        [Range(0, 100)]
        public decimal MasteryThreshold { get; set; } = 60m;

        [Range(1, 30)]
        public int QuestionCount { get; set; } = 10;

        [StringLength(200)]
        public string? Title { get; set; }

        public DateTime? DueAt { get; set; }

        public AssignmentMode Mode { get; set; } = AssignmentMode.Practice;
    }

    public sealed class ListWeeklyDigestsRequest : PagingRequest
    {
        public int? DigestId { get; set; }
        public int? StudentId { get; set; }
        public bool UnreadOnly { get; set; }
    }
}
