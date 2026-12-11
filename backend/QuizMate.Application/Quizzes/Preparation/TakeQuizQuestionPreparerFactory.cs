using QuizMate.Domain.Enums;

namespace QuizMate.Application.Quizzes.Preparation
{
    internal static class TakeQuizQuestionPreparerFactory
    {
        private static readonly IReadOnlyDictionary<QuestionType, ITakeQuizQuestionPreparer> Preparers = BuildLookup(
            [
                new MatchingTakeQuizQuestionPreparer(),
                new OrderingTakeQuizQuestionPreparer(),
            ]);

        // Most question types need no preparation, so a missing preparer is not an error.
        public static ITakeQuizQuestionPreparer? Find(QuestionType questionType) =>
            Preparers.GetValueOrDefault(questionType);

        private static IReadOnlyDictionary<QuestionType, ITakeQuizQuestionPreparer> BuildLookup(
            IEnumerable<ITakeQuizQuestionPreparer> preparers)
        {
            var lookup = new Dictionary<QuestionType, ITakeQuizQuestionPreparer>();
            foreach (var preparer in preparers)
            {
                foreach (var type in preparer.SupportedTypes)
                {
                    if (!lookup.TryAdd(type, preparer))
                    {
                        throw new InvalidOperationException(
                            $"More than one take-quiz question preparer is registered for question type '{type}'.");
                    }
                }
            }

            return lookup;
        }
    }
}
