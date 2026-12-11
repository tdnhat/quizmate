using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Quizzes.Grading
{
    internal static class QuestionGraderFactory
    {
        private static readonly IReadOnlyDictionary<QuestionType, IQuestionGrader> Graders = BuildLookup(
            [
                new SingleChoiceQuestionGrader(),
                new MultipleChoiceQuestionGrader(),
                new FillInTheBlankQuestionGrader(),
                new MatchingQuestionGrader(),
                new OrderingQuestionGrader(),
            ]);

        public static IQuestionGrader? Find(QuestionType questionType) =>
            Graders.GetValueOrDefault(questionType);

        public static IQuestionGrader Get(QuestionType questionType) =>
            Find(questionType)
            ?? throw new BadRequestException($"Unsupported question type '{questionType}'.");

        private static IReadOnlyDictionary<QuestionType, IQuestionGrader> BuildLookup(
            IEnumerable<IQuestionGrader> graders)
        {
            var lookup = new Dictionary<QuestionType, IQuestionGrader>();
            foreach (var grader in graders)
            {
                foreach (var type in grader.SupportedTypes)
                {
                    if (!lookup.TryAdd(type, grader))
                    {
                        throw new InvalidOperationException(
                            $"More than one question grader is registered for question type '{type}'.");
                    }
                }
            }

            return lookup;
        }
    }
}
