using System.Text.Json;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Results.Grading
{
    internal sealed class MultipleChoiceQuestionGrader : IQuestionGrader
    {
        public IReadOnlyCollection<QuestionType> SupportedTypes => [QuestionType.MultipleChoice];

        public QuestionGradeOutcome Grade(Question question
            , SubmittedAnswerInput input
            , QuestionGradingConfig config)
        {
            var selectedIds = (input.SelectedAnswerIds ?? (input.AnswerId.HasValue ? [input.AnswerId.Value] : []))
                .Distinct()
                .ToList();

            var answerById = question.Answers.ToDictionary(answer => answer.Id);
            foreach (var answerId in selectedIds)
            {
                if (!answerById.ContainsKey(answerId))
                {
                    throw new BadRequestException("Each answer must belong to its question in this quiz.");
                }
            }

            var correctIds = question.Answers
                .Where(answer => answer.IsCorrect)
                .Select(answer => answer.Id)
                .ToHashSet();

            var isExactMatch = selectedIds.Count == correctIds.Count
                && selectedIds.All(answerId => correctIds.Contains(answerId));

            decimal earnedPoints;
            if (isExactMatch)
            {
                earnedPoints = question.Points;
            }
            else if (config.AllowPartialCredit && correctIds.Count > 0)
            {
                var correctPicked = selectedIds.Count(answerId => correctIds.Contains(answerId));
                var wrongPicked = selectedIds.Count - correctPicked;
                var ratio = Math.Max(0m, (decimal)(correctPicked - wrongPicked) / correctIds.Count);
                earnedPoints = Math.Round(ratio * question.Points, 2, MidpointRounding.AwayFromZero);
            }
            else
            {
                earnedPoints = 0m;
            }

            var payload = JsonSerializer.Serialize(new { selectedAnswerIds = selectedIds });
            return new QuestionGradeOutcome(isExactMatch, earnedPoints, null, payload);
        }
    }
}
