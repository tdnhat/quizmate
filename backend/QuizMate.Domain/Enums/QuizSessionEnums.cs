namespace QuizMate.Domain.Enums
{
    /// <summary>Where a live session is in its life: Waiting -> Active -> Completed. Stored as the member name.</summary>
    public enum QuizSessionStatus
    {
        Waiting,
        Active,
        Completed,
    }

    /// <summary>
    /// What the client shows for a live session. Finer than <see cref="QuizSessionStatus"/>: an active session is
    /// either playing a question or between questions. Sent as the member name.
    /// </summary>
    public enum LiveSessionState
    {
        Active,
        BetweenQuestions,
        ShowingResults,
        Ended,
    }
}
