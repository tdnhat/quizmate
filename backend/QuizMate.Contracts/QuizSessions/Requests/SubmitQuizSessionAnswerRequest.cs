using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.QuizSessions.Requests
{
    public sealed class SubmitQuizSessionAnswerRequest
    {
        [Range(1, int.MaxValue)]
        public int QuestionId { get; set; }

        [Range(1, int.MaxValue)]
        public int AnswerId { get; set; }

        public int? TimeTaken { get; set; }
    }
}
