using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Validation
{
    internal sealed class MatchingQuestionValidator : IQuestionValidator
    {
        public IReadOnlyCollection<QuestionType> SupportedTypes => [QuestionType.Matching];

        public IEnumerable<(string Field, string Message)> Validate(IReadOnlyList<AnswerDraft> answers)
        {
            if (answers.Count < Question.MinAnswers)
            {
                yield return ("answers", $"A matching question must have at least {Question.MinAnswers} pairs.");
            }

            if (answers.Any(answer => string.IsNullOrWhiteSpace(answer.MatchText)))
            {
                yield return ("answers", "Every matching pair must have both left text and match text.");
            }
        }
    }
}
