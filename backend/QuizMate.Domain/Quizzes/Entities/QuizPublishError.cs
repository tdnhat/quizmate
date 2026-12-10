namespace QuizMate.Domain.Quizzes.Entities
{
    /// <summary>One reason a draft cannot be published. A null question index refers to the quiz details.</summary>
    public sealed record QuizPublishError(int? QuestionIndex, string Field, string Message);
}
