namespace QuizMate.Contracts.ResultAnswer
{
    public class CreateResultAnswerRequestDto
    {
        public string QuestionId { get; set; }
        public string AnswerId { get; set; }
    }
}