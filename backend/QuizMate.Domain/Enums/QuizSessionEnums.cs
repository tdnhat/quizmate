namespace QuizMate.Domain.Enums
{
    public enum QuizSessionStatus
    {
        Waiting,
        Active,
        Completed,
    }

    public enum LiveSessionState
    {
        Active,
        BetweenQuestions,
        ShowingResults,
        Ended,
    }
}
