namespace QuizMate.Domain.Results.Repositories
{
    public sealed record BestQuizResult(int UserId
        , decimal Score
        , decimal MaxScore
        , int TimeTaken
        , DateTime AttemptedAt);
}
