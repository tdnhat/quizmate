using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Analytics.Metrics
{
    /// <summary>One submitted result, reduced to what the activity summary needs.</summary>
    public readonly record struct StudyAttempt(int TimeTaken, ResultSource Source, decimal Score, decimal MaxScore);

    /// <summary>
    /// A student's activity over a period, shared by the parent dashboard and the weekly digest.
    /// Retries count toward study time but not as completed quizzes or in the pass rate.
    /// </summary>
    public sealed record StudyActivity(int StudySeconds
        , int QuizzesCompleted
        , int AssignmentsCompleted
        , decimal AveragePassRate)
    {
        public bool IsEmpty => StudySeconds == 0 && QuizzesCompleted == 0 && AssignmentsCompleted == 0;

        public static StudyActivity Summarize(IReadOnlyCollection<StudyAttempt> attempts)
        {
            var fullAttempts = attempts.Where(attempt => attempt.Source != ResultSource.Retry).ToList();
            var averagePassRate = fullAttempts.Count > 0
                ? fullAttempts.Average(attempt => attempt.MaxScore > 0 ? attempt.Score / attempt.MaxScore * 100m : 0m)
                : 0m;

            return new StudyActivity(attempts.Sum(attempt => attempt.TimeTaken)
                , fullAttempts.Count
                , attempts.Count(attempt => attempt.Source == ResultSource.Assignment)
                , averagePassRate);
        }
    }
}
