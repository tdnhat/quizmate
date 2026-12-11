using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Validation
{
    internal sealed class SingleChoiceQuestionValidator : IQuestionValidator
    {
        public IReadOnlyCollection<QuestionType> SupportedTypes => [QuestionType.SingleChoice];

        public IEnumerable<(string Field, string Message)> Validate(IReadOnlyList<AnswerDraft> answers)
        {
            if (answers.Count < Question.MinAnswers)
            {
                yield return ("answers", $"A single-choice question must have at least {Question.MinAnswers} answers.");
            }

            if (answers.Count(answer => answer.IsCorrect) != 1)
            {
                yield return ("answers", "A single-choice question must have exactly one correct answer.");
            }
        }
    }
}
