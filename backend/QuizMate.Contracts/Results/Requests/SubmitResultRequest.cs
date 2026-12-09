namespace QuizMate.Contracts.Results.Requests
{
    public sealed class SubmitResultRequest
    {
        public int QuizId { get; set; }
        public int TimeTaken { get; set; }
        public List<SubmitResultAnswerRequest> ResultAnswers { get; set; } = null!;
    }

    public sealed class SubmitResultAnswerRequest
    {
        public int QuestionId { get; set; }
        public int AnswerId { get; set; }
    }
}
