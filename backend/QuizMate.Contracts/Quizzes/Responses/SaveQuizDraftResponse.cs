namespace QuizMate.Contracts.Quizzes.Responses
{
    public sealed class SaveQuizDraftResponse
    {
        public int Id { get; set; }
        public uint DraftVersion { get; set; }
        public string Status { get; set; } = string.Empty;
        public int? PublishedId { get; set; }
        public bool HasUnpublishedChanges { get; set; }
        /// <summary>Question and answer IDs in the order submitted by the editor.</summary>
        public List<DraftQuestionResponse> Questions { get; set; } = [];

        public sealed class DraftQuestionResponse
        {
            public int Id { get; set; }
            public List<int> AnswerIds { get; set; } = [];
        }
    }
}
