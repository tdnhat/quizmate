using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.QuizSession
{
    public class SubmitAnswerRequestDto
    {
        [Range(1, int.MaxValue)]
        public int QuestionId { get; set; }
        
        [Range(1, int.MaxValue)]
        public int AnswerId { get; set; }
        
        public TimeSpan TimeTaken { get; set; }
    }
}