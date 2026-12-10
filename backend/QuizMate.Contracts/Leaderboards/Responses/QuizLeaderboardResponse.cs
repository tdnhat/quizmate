namespace QuizMate.Contracts.Leaderboards.Responses
{
    public sealed class QuizLeaderboardResponse
    {
        public int QuizId { get; set; }
        public List<QuizLeaderboardEntryResponse> Entries { get; set; } = [];
        public int? CurrentUserRank { get; set; }
        public QuizLeaderboardEntryResponse? CurrentUserEntry { get; set; }
        public int TotalRankedUsers { get; set; }
    }
}
