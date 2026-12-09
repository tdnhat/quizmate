namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>
    /// Message of QuizSessionStarted and QuizSessionQuestionCompleted: the session's new <see cref="State"/>
    /// (Active, BetweenQuestions).
    /// </summary>
    public class QuizSessionStateMessage
    {
        public int SessionId { get; set; }
        public string State { get; set; } = string.Empty;
        public string QuizTitle { get; set; } = string.Empty;
    }
}
