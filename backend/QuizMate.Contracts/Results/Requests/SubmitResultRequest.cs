namespace QuizMate.Contracts.Results.Requests
{
    public sealed class SubmitResultRequest
    {
        public int QuizId { get; set; }
        public int? PublishedId { get; set; }
        public int TimeTaken { get; set; }
        public List<SubmitResultAnswerRequest> ResultAnswers { get; set; } = null!;
    }
}
