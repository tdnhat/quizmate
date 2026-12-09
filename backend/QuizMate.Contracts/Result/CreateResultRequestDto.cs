using QuizMate.Contracts.ResultAnswer;

namespace QuizMate.Contracts.Result
{
    public class CreateResultRequestDto
    {
        public int QuizId { get; set; }
        public int TimeTaken { get; set; }
        public List<CreateResultAnswerRequestDto> ResultAnswers { get; set; } = null!;
    }
}