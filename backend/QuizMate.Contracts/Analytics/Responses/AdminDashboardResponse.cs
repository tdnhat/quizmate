namespace QuizMate.Contracts.Analytics.Responses
{
    public sealed record AdminDashboardResponse(
        int PublicQuizzesCount,
        int PublicQuizzesWeeklyDelta,
        int AttemptsLast30Days,
        double PassRateLast30Days,
        Dictionary<string, int> ActiveUsersByRole,
        int CurriculumTopicsCount,
        int PendingApprovalCount,
        int ReportedQuizzesCount);
}
