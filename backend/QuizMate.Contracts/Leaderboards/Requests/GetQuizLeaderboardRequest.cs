using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.Leaderboards.Requests
{
    public sealed class GetQuizLeaderboardRequest
    {
        public const int DefaultTop = 10;
        public const int MinTop = 1;
        public const int MaxTop = 100;

        [Range(MinTop, MaxTop)]
        public int Top { get; set; } = DefaultTop;
    }
}
