using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Validation
{
    internal sealed class MultipleChoiceQuestionValidator : IQuestionValidator
    {
        public IReadOnlyCollection<QuestionType> SupportedTypes => [QuestionType.MultipleChoice];

        public IEnumerable<(string Field, string Message)> Validate(IReadOnlyList<AnswerDraft> answers)
        {
            if (answers.Count < Question.MinAnswers)
            {
                yield return ("answers", $"A multiple-choice question must have at least {Question.MinAnswers} answers.");
            }

            if (!answers.Any(answer => answer.IsCorrect))
            {
                yield return ("answers", "A multiple-choice question must have at least one correct answer.");
            }
        }
    }
}
