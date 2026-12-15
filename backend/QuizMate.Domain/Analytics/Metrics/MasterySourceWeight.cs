using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Analytics.Metrics
{
    /// <summary>How much one answer moves topic mastery, by where the answer came from.</summary>
    public static class MasterySourceWeight
    {
        /// <summary>Live session answers are timed and shared with the class, so they count least.</summary>
        public const decimal LiveSession = 0.75m;

        public static decimal For(ResultSource source) => source switch
        {
            ResultSource.Assignment => 1.0m,
            ResultSource.Solo => 0.9m,
            _ => 0.85m,
        };
    }
}
