namespace QuizMate.Contracts.QuizSession
{
    /// <summary>
    /// Final standings of a live session. Sent as the SignalR "quizEnded" payload and
    /// returned by GET /api/quiz-sessions/{id}/results. Contains no entity references,
    /// so it serializes without reference cycles.
    /// </summary>
    public class QuizSessionResultDto
    {
        public const int TopParticipantCount = 5;

        public string Id { get; set; } = string.Empty;
        public string SessionId { get; set; } = string.Empty;
        public string QuizId { get; set; } = string.Empty;
        public string QuizTitle { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime? StartedAt { get; set; }
        public DateTime? CompletedAt { get; set; }
        public int TotalParticipants { get; set; }
        public List<ParticipantResultDto> Participants { get; set; } = new();
        public List<ParticipantResultDto> TopParticipants { get; set; } = new();
    }

    public class ParticipantResultDto
    {
        public string UserId { get; set; } = string.Empty;
        public string Username { get; set; } = string.Empty;
        public int Score { get; set; }
        public bool IsActive { get; set; }
        public int Rank { get; set; }
    }
}
