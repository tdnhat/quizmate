namespace QuizMate.Contracts.Quizzes.Responses
{
    /// <summary>Dry-run result of publishing a quiz; the same errors a publish request would report.</summary>
    public sealed class QuizPublishValidationResponse
    {
        public uint DraftVersion { get; set; }
        public int ClassroomCount { get; set; }
        public int AssignmentCount { get; set; }
        public bool DetailsChanged { get; set; }
        public bool QuestionsChanged { get; set; }
        public int QuestionCount { get; set; }
        public bool IsValid { get; set; }
        public bool HasBrokenReferences { get; set; }
        public List<QuizPublishErrorResponse> Errors { get; set; } = [];
    }

    public sealed class QuizPublishErrorResponse
    {
        public int? QuestionIndex { get; set; }
        public int? QuestionId { get; set; }
        public string Field { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public bool IsBroken { get; set; }
    }
}
