namespace QuizMate.Contracts.QuizSessions.Responses
{
    public class LiveQuestionResponse
    {
        public int QuestionIndex { get; set; }
        public int QuestionId { get; set; }
        public string Text { get; set; } = string.Empty;
        public string QuestionType { get; set; } = string.Empty;
        public string ContentFormat { get; set; } = string.Empty;
        public string? ImageUrl { get; set; }
        public string? AudioUrl { get; set; }

        /// <summary>Seconds to answer: the question's own limit, else the session default.</summary>
        public int TimeLimitSeconds { get; set; }

        /// <summary>Seconds left to answer when this response was made: the full limit when the question starts, less for a late join or reconnect.</summary>
        public int RemainingSeconds { get; set; }

        /// <summary>Empty for fill-in-the-blank (its answer rows are the accepted answers); shuffled for ordering.</summary>
        public List<LiveAnswerResponse> Answers { get; set; } = [];

        /// <summary>The right-hand texts of a matching question, shuffled; empty for other types.</summary>
        public List<string> MatchOptions { get; set; } = [];
    }
}
