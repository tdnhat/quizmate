using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Validation
{
    internal sealed class OrderingQuestionValidator : IQuestionValidator
    {
        public IReadOnlyCollection<QuestionType> SupportedTypes => [QuestionType.Ordering];

        public IEnumerable<(string Field, string Message)> Validate(IReadOnlyList<AnswerDraft> answers)
        {
            if (answers.Count < Question.MinAnswers)
            {
                yield return ("answers", $"An ordering question must have at least {Question.MinAnswers} items.");
            }

            var orderSet = answers
                .Where(answer => answer.OrderIndex.HasValue)
                .Select(answer => answer.OrderIndex!.Value)
                .ToHashSet();

            if (orderSet.Count != answers.Count
                || Enumerable.Range(0, answers.Count).Any(expected => !orderSet.Contains(expected)))
            {
                yield return ("answers", $"Ordering items must have unique orderIndex values from 0 to {answers.Count - 1}.");
            }
        }
    }
}
