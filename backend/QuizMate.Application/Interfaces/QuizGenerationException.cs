namespace QuizMate.Application.Interfaces
{
    public sealed class QuizGenerationException(bool timedOut = false)
        : Exception(timedOut ? "Quiz generation timed out." : "AI service returned an unusable quiz.")
    {
        public bool TimedOut { get; } = timedOut;
    }
}
