using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Quizzes.Validation
{
    internal static class QuestionValidatorFactory
    {
        private static readonly IReadOnlyDictionary<QuestionType, IQuestionValidator> Validators = BuildLookup(
            [
                new SingleChoiceQuestionValidator(),
                new MultipleChoiceQuestionValidator(),
                new TrueFalseQuestionValidator(),
                new FillInTheBlankQuestionValidator(),
                new MatchingQuestionValidator(),
                new OrderingQuestionValidator(),
            ]);

        public static IQuestionValidator? Find(QuestionType questionType) =>
            Validators.GetValueOrDefault(questionType);

        private static IReadOnlyDictionary<QuestionType, IQuestionValidator> BuildLookup(
            IEnumerable<IQuestionValidator> validators)
        {
            var lookup = new Dictionary<QuestionType, IQuestionValidator>();
            foreach (var validator in validators)
            {
                foreach (var type in validator.SupportedTypes)
                {
                    if (!lookup.TryAdd(type, validator))
                    {
                        throw new InvalidOperationException(
                            $"More than one question validator is registered for question type '{type}'.");
                    }
                }
            }

            return lookup;
        }
    }
}
