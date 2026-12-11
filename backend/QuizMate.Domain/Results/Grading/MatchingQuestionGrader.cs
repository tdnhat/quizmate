using System.Text.Json;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Results.Grading
{
    internal sealed class MatchingQuestionGrader : IQuestionGrader
    {
        public IReadOnlyCollection<QuestionType> SupportedTypes => [QuestionType.Matching];

        public QuestionGradeOutcome Grade(Question question
            , SubmittedAnswerInput input
            , QuestionGradingConfig config)
        {
            var pairs = input.MatchingPairs ?? [];
            var answerById = question.Answers.ToDictionary(answer => answer.Id);
            if (pairs.GroupBy(pair => pair.AnswerId).Any(group => group.Count() > 1))
            {
                throw new BadRequestException("Each matching item can be paired only once.");
            }

            var matchedCount = 0;
            foreach (var pair in pairs)
            {
                if (!answerById.TryGetValue(pair.AnswerId, out var answer))
                {
                    throw new BadRequestException("Each matching pair must belong to its question in this quiz.");
                }

                var submitted = (pair.MatchedText ?? string.Empty).Trim();
                var expected = (answer.MatchText ?? string.Empty).Trim();
                if (string.Equals(submitted, expected, StringComparison.OrdinalIgnoreCase))
                {
                    matchedCount++;
                }
            }

            var totalPairs = question.Answers.Count;
            var isCorrect = totalPairs > 0 && matchedCount == totalPairs;
            decimal earnedPoints;
            if (isCorrect)
            {
                earnedPoints = question.Points;
            }
            else if (config.AllowPartialCredit && totalPairs > 0)
            {
                earnedPoints = Math.Round(((decimal)matchedCount / totalPairs) * question.Points, 2, MidpointRounding.AwayFromZero);
            }
            else
            {
                earnedPoints = 0m;
            }

            var payload = JsonSerializer.Serialize(new
            {
                pairs = pairs.Select(pair => new { answerId = pair.AnswerId, matchedText = pair.MatchedText }),
            });
            return new QuestionGradeOutcome(isCorrect, earnedPoints, null, payload);
        }
    }
}
