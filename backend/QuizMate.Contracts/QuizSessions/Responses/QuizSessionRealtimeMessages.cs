using QuizMate.Contracts.QuizSession;

namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>
    /// Message of QuizSessionStarted and QuizSessionQuestionCompleted: the session's new <see cref="State"/>
    /// (Active, BetweenQuestions).
    /// </summary>
    public class QuizSessionStateDto
    {
        public int SessionId { get; set; }
        public string State { get; set; } = string.Empty;
        public string QuizTitle { get; set; } = string.Empty;
    }

    /// <summary>
    /// Message of QuizSessionCompleted (no more questions, <see cref="State"/> ShowingResults) and QuizSessionEnded
    /// (the host ended it, <see cref="State"/> Ended), with the final standings.
    /// </summary>
    public class QuizSessionCompletedDto
    {
        public int SessionId { get; set; }
        public string State { get; set; } = string.Empty;
        public string QuizTitle { get; set; } = string.Empty;
        public QuizSessionResultResponse Results { get; set; } = new();
    }
}
