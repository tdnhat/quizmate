namespace QuizMate.Domain.Results.Repositories
{
    public sealed record BestQuizResult(int UserId
        , int Score
        , int MaxScore
        , int TimeTaken
        , DateTime AttemptedAt);
}
