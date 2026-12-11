namespace QuizMate.Contracts.Results.Requests
{
    public sealed class SubmitResultAnswerRequest
    {
        public int QuestionId { get; set; }
        public int? AnswerId { get; set; }
        public List<int>? SelectedAnswerIds { get; set; }
        public string? TextAnswer { get; set; }
        public List<MatchingPairRequest>? MatchingPairs { get; set; }
        public List<int>? OrderedAnswerIds { get; set; }
    }

    public sealed class MatchingPairRequest
    {
        public int AnswerId { get; set; }
        public string MatchedText { get; set; } = string.Empty;
    }
}
