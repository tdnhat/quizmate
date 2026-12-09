namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>Response of POST /api/quiz-sessions/{id}/answers, for the player who answered.</summary>
    public class SubmitQuizSessionAnswerResponse
    {
        public bool IsCorrect { get; set; }
        public int Points { get; set; }
        public int BasePoints { get; set; }
        public int TimeBonus { get; set; }
        public int? TimeTaken { get; set; }
        public int NewScore { get; set; }
    }
}
