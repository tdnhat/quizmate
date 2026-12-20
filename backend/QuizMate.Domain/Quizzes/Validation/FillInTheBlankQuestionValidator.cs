using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Validation
{
    internal sealed class FillInTheBlankQuestionValidator : IQuestionValidator
    {
        public IReadOnlyCollection<QuestionType> SupportedTypes => [QuestionType.FillInTheBlank];

        public IEnumerable<(string Field, string Message)> Validate(IReadOnlyList<AnswerDraft> answers)
        {
            if (answers.Count < 1)
            {
                yield return ("answers", "A fill-in-the-blank question must have at least 1 accepted answer.");
                yield break;
            }

            if (!answers.Any(answer => answer.IsCorrect))
            {
                yield return ("answers", "A fill-in-the-blank question must mark at least one accepted answer as correct.");
            }
        }
    }
}
