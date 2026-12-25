using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.Results.Requests
{
    public sealed class UpdateResultFeedbackRequest
    {
        [MaxLength(2000)]
        public string? Feedback { get; set; }
    }
}
