using System.Text.Json;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Grading
{
    internal sealed class OrderingQuestionGrader : IQuestionGrader
    {
        public IReadOnlyCollection<QuestionType> SupportedTypes => [QuestionType.Ordering];

        public QuestionGradeOutcome Grade(Question question
            , SubmittedAnswerInput input
            , QuestionGradingConfig config)
        {
            var orderedIds = input.OrderedAnswerIds ?? [];
            var expectedOrder = question.Answers
                .OrderBy(answer => answer.OrderIndex ?? answer.Index)
                .Select(answer => answer.Id)
                .ToList();

            if (orderedIds.Count != expectedOrder.Count
                || orderedIds.Distinct().Count() != expectedOrder.Count
                || !orderedIds.All(id => expectedOrder.Contains(id)))
            {
                throw new BadRequestException("Ordering submission must include every item in the question exactly once.");
            }

            var exactPositions = 0;
            for (var index = 0; index < expectedOrder.Count; index++)
            {
                if (orderedIds[index] == expectedOrder[index])
                {
                    exactPositions++;
                }
            }

            var isCorrect = exactPositions == expectedOrder.Count;
            decimal earnedPoints;
            if (isCorrect)
            {
                earnedPoints = question.Points;
            }
            else if (config.AllowPartialCredit && expectedOrder.Count > 0)
            {
                earnedPoints = Math.Round(((decimal)exactPositions / expectedOrder.Count) * question.Points, 2, MidpointRounding.AwayFromZero);
            }
            else
            {
                earnedPoints = 0m;
            }

            var payload = JsonSerializer.Serialize(new { orderedAnswerIds = orderedIds });
            return new QuestionGradeOutcome(isCorrect, earnedPoints, null, payload);
        }
    }
}
