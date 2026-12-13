namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>The right answer to one live-session question, given once answering it has closed.</summary>
    public class QuizSessionAnswerKeyResponse
    {
        public int QuestionId { get; set; }

        /// <summary>Ids of the correct answers for single-choice, multiple-choice and true/false; in order for ordering; empty otherwise.</summary>
        public List<int> CorrectAnswerIds { get; set; } = [];

        /// <summary>
        /// The right answer as text lines: the correct choices, the accepted answers of a fill-in-the-blank,
        /// "left → right" for each matching pair, or the items in order for ordering.
        /// </summary>
        public List<string> CorrectAnswers { get; set; } = [];

        public string? Explanation { get; set; }
    }
}
