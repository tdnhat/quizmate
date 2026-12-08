using QuizMate.Contracts.ResultAnswer;

namespace QuizMate.Contracts.Result
{
    public class CreateResultRequestDto
    {
        public string QuizId { get; set; }
        public int TimeTaken { get; set; }
        public List<CreateResultAnswerRequestDto> ResultAnswers { get; set; }
    }
}