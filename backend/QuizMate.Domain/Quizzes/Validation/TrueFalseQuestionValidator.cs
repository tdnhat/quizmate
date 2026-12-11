using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Validation
{
    internal sealed class TrueFalseQuestionValidator : IQuestionValidator
    {
        public IReadOnlyCollection<QuestionType> SupportedTypes => [QuestionType.TrueFalse];

        public IEnumerable<(string Field, string Message)> Validate(IReadOnlyList<AnswerDraft> answers)
        {
            if (answers.Count != 2)
            {
                yield return ("answers", "A true/false question must have exactly 2 answers.");
            }

            if (answers.Count(answer => answer.IsCorrect) != 1)
            {
                yield return ("answers", "A true/false question must have exactly one correct answer.");
            }
        }
    }
}
