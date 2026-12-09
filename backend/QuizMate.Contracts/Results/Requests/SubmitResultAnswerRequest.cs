namespace QuizMate.Contracts.Results.Requests
{
    public sealed class SubmitResultAnswerRequest
    {
        public int QuestionId { get; set; }
        public int AnswerId { get; set; }
    }
}
