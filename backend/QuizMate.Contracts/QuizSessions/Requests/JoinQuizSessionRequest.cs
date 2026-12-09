namespace QuizMate.Contracts.QuizSessions.Requests
{
    public sealed class JoinQuizSessionRequest
    {
        /// <summary>Required for a new participant joining a private quiz's session.</summary>
        public string? JoinCode { get; set; }
    }
}
