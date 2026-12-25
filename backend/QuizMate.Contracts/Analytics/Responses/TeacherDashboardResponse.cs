namespace QuizMate.Contracts.Analytics.Responses
{
    public sealed record TeacherDashboardResponse(
        int ActiveClassCount,
        int TotalStudents,
        int WeeklySubmissions,
        double WeeklySubmissionsDeltaPercent,
        int OpenAssignmentCount,
        int PendingJoinRequestsCount,
        int WeakTopicsCount);
}
