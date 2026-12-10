using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.QuizSessions.Requests
{
    public class CreateQuizSessionRequest
    {
        [Range(1, int.MaxValue)]
        public int QuizId { get; set; }

        [Range(1, int.MaxValue)]
        public int? ClassroomId { get; set; }
    }
}
