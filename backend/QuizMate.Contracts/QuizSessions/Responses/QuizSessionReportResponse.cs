namespace QuizMate.Contracts.QuizSessions.Responses
{
    public sealed class QuizSessionReportResponse
    {
        public int SessionId { get; set; }
        public int QuizId { get; set; }
        public int PublishedId { get; set; }
        public string QuizTitle { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime? StartedAt { get; set; }
        public DateTime? CompletedAt { get; set; }
        public int TotalParticipants { get; set; }
        public int CompletedParticipants { get; set; }
        public int TotalQuestionCount { get; set; }
        public int OpenedQuestionCount { get; set; }
        public List<QuizSessionQuestionReportResponse> Questions { get; set; } = [];
    }

    public sealed class QuizSessionQuestionReportResponse
    {
        public int QuestionId { get; set; }
        public int Index { get; set; }
        public string Text { get; set; } = string.Empty;
        public string QuestionType { get; set; } = string.Empty;

        /// <summary>
        /// Whether <see cref="Answers"/> carry selection counts: true for single choice, true/false and multiple choice.
        /// Fill-in-the-blank, matching and ordering report only correct, incorrect and unanswered counts.
        /// </summary>
        public bool HasAnswerBreakdown { get; set; }

        /// <summary>Fully correct answers. A partial-credit answer counts as incorrect.</summary>
        public int CorrectCount { get; set; }
        public int IncorrectCount { get; set; }
        public int UnansweredCount { get; set; }
        public QuizSessionWrongAnswerResponse? MostCommonWrongAnswer { get; set; }
        public List<QuizSessionAnswerBreakdownResponse> Answers { get; set; } = [];
    }

    public sealed class QuizSessionWrongAnswerResponse
    {
        public int AnswerId { get; set; }
        public int Index { get; set; }
        public string Text { get; set; } = string.Empty;
        public int SelectionCount { get; set; }
    }

    public sealed class QuizSessionAnswerBreakdownResponse
    {
        public int AnswerId { get; set; }
        public int Index { get; set; }
        public string Text { get; set; } = string.Empty;
        public bool IsCorrect { get; set; }
        public int SelectionCount { get; set; }
    }
}
