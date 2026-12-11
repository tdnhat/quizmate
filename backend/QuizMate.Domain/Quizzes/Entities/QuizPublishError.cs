namespace QuizMate.Domain.Quizzes.Entities
{
    public sealed record QuizPublishError(int? QuestionIndex, string Field, string Message);
}
