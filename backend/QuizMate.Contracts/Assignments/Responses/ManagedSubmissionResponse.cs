namespace QuizMate.Contracts.Assignments.Responses
{
    public sealed record ManagedSubmissionResponse(int ClassroomId, string ClassroomName,
        int AssignmentId, string Title, int StudentId, string DisplayName, string UserName,
        DateTime? DueAt, string SubmissionStatus, int AttemptCount, decimal? BestScore,
        decimal? MaxScore, DateTime? LastSubmittedAt);
}
