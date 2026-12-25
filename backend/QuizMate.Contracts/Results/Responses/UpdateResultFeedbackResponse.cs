namespace QuizMate.Contracts.Results.Responses
{
    public sealed record UpdateResultFeedbackResponse(
        int ResultId,
        string? TeacherFeedback,
        DateTime? FeedbackUpdatedAt);
}
