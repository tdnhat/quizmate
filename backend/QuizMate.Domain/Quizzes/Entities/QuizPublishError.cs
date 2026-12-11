namespace QuizMate.Domain.Quizzes.Entities
{
    /// <summary>
    /// One reason a quiz cannot be published. <see cref="QuestionIndex"/> is the question's position in the quiz
    /// (null for quiz-level problems). <see cref="IsBroken"/> marks a reference to curriculum data that is missing,
    /// inactive or no longer matches the quiz's subject: the author fixes it by choosing another value.
    /// </summary>
    public sealed record QuizPublishError(
        int? QuestionIndex,
        string Field,
        string Message,
        int? QuestionId = null,
        bool IsBroken = false);
}
