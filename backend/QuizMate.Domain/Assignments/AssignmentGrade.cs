using QuizMate.Domain.Results.Entities;

namespace QuizMate.Domain.Assignments
{
    public enum SubmissionStatus { NotAssigned, NotStarted, Submitted, Late }

    public sealed record AssignmentGrade(int AssignmentId, int StudentId, int AttemptCount,
        decimal BestScore, decimal MaxScore, DateTime LastSubmittedAt, int BestResultId, bool IsPassed)
    {
        public double BestPassRate => MaxScore > 0 ? (double)(BestScore / MaxScore) : 0d;

        public static SubmissionStatus Status(AssignmentGrade? grade, DateTime? dueAt, bool targeted = true)
        {
            if (grade == null)
            {
                return targeted ? SubmissionStatus.NotStarted : SubmissionStatus.NotAssigned;
            }

            return grade.LastSubmittedAt > dueAt ? SubmissionStatus.Late : SubmissionStatus.Submitted;
        }

        // Keep grouping and the ordered first row in the provider query.
        public static IQueryable<AssignmentGrade> Summarize(IQueryable<Result> results) =>
            results.Where(result => result.AssignmentId.HasValue)
                .GroupBy(result => new { result.AssignmentId, result.UserId })
                .Select(group => new
                {
                    AssignmentId = group.Key.AssignmentId!.Value,
                    group.Key.UserId,
                    Count = group.Count(),
                    Last = group.Max(result => result.AttemptedAt),
                    BestId = group.OrderByDescending(result => result.MaxScore > 0 ? result.Score / result.MaxScore : 0m)
                        .ThenByDescending(result => result.Score)
                        .ThenBy(result => result.Id)
                        .Select(result => result.Id)
                        .First(),
                })
                .Join(results, row => row.BestId, result => result.Id, (row, best) =>
                    new AssignmentGrade(row.AssignmentId, row.UserId, row.Count,
                        best.Score, best.MaxScore, row.Last, best.Id, best.IsPassed));
    }
}
