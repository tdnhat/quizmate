namespace QuizMate.Contracts.Leaderboards.Responses
{
    public sealed class QuizLeaderboardUpdatedMessage
    {
        public int QuizId { get; set; }
        public List<QuizLeaderboardEntryResponse> Entries { get; set; } = [];
        public int TotalRankedUsers { get; set; }
    }
}
