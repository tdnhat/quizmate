namespace QuizMate.Domain.Quizzes.Grading
{
    /// <summary>
    /// The right answer to a question. <see cref="AnswerIds"/> holds the correct choices, or every item in order for
    /// ordering, and is empty for fill-in-the-blank and matching. <see cref="Answers"/> holds the same as text lines:
    /// the accepted answers of a fill-in-the-blank and "left → right" for each matching pair.
    /// </summary>
    public sealed record QuestionAnswerKey(IReadOnlyList<int> AnswerIds, IReadOnlyList<string> Answers);
}
