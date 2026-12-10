using System.Linq.Expressions;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Contracts.Leaderboards.Responses
{
    public sealed class QuizLeaderboardEntryResponse
    {
        public int Rank { get; set; }
        public int UserId { get; set; }
        public string Username { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
        public string AvatarUrl { get; set; } = string.Empty;
        public int Score { get; set; }
        public int MaxScore { get; set; }
        public double PassRate { get; set; }
        public int TimeTaken { get; set; }
        public DateTime AttemptedAt { get; set; }

        private static readonly Expression<Func<Result, QuizLeaderboardEntryResponse>> Selection = result => new QuizLeaderboardEntryResponse
        {
            UserId = result.AppUserId,
            Username = result.AppUser.UserName ?? string.Empty,
            DisplayName = result.AppUser.DisplayName,
            AvatarUrl = result.AppUser.AvatarUrl,
            Score = result.Score,
            MaxScore = result.MaxScore,
            PassRate = result.MaxScore > 0 ? (double)result.Score / result.MaxScore : 0d,
            TimeTaken = result.TimeTaken,
            AttemptedAt = result.AttemptedAt,
        };

        public static Expression<Func<Result, QuizLeaderboardEntryResponse>> GetSelection() => Selection;
    }
}
