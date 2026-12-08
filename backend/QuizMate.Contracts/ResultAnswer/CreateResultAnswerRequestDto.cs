namespace QuizMate.Contracts.ResultAnswer
{
    public class CreateResultAnswerRequestDto
    {
        public int QuestionId { get; set; }
        public int AnswerId { get; set; }
    }
}