namespace QuizMate.Application.Analytics
{
    /// <summary>Shared cut-offs for reading a 0–100 topic mastery score.</summary>
    internal static class MasteryThresholds
    {
        public const decimal Strong = 80m;
        public const decimal Weak = 60m;
        public const int HighlightCount = 5;
        public const int RecentDays = 7;
    }
}
