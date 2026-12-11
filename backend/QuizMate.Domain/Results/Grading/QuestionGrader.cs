using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Results.Grading
{
    internal sealed record QuestionGradeOutcome(
        bool IsCorrect,
        decimal EarnedPoints,
        int? SingleAnswerId,
        string SubmittedPayloadJson);

    internal static class QuestionGrader
    {
        public static QuestionGradeOutcome Grade(Question question, SubmittedAnswerInput input)
        {
            var config = QuestionGradingConfig.Parse(question.GradingConfig);
            var grader = QuestionGraderFactory.Get(question.QuestionType);
            return grader.Grade(question, input, config);
        }
    }
}
