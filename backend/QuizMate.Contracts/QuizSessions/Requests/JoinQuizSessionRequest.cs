namespace QuizMate.Contracts.QuizSessions.Requests
{
    /// <summary>Body of POST /api/quiz-sessions/{id}/join. A private quiz's session needs its join code.</summary>
    public sealed class JoinQuizSessionRequest
    {
        public string? JoinCode { get; set; }
    }
}
