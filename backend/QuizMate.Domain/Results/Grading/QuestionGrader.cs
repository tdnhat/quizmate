using System.Text.Json;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Results.Grading
{
    internal sealed record QuestionGradeOutcome(
        bool IsCorrect,
        decimal EarnedPoints,
        int? SingleAnswerId,
        string SubmittedPayloadJson);

    internal static class QuestionGrader
    {
        public static QuestionGradeOutcome Grade(Question question, SubmittedAnswerInput input)
        {
            var config = QuestionGradingConfig.Parse(question.GradingConfig);

            return question.QuestionType switch
            {
                QuestionType.SingleChoice or QuestionType.TrueFalse => GradeSingleChoice(question, input),
                QuestionType.MultipleChoice => GradeMultipleChoice(question, input, config),
                QuestionType.FillInTheBlank => GradeFillInTheBlank(question, input, config),
                QuestionType.Matching => GradeMatching(question, input, config),
                QuestionType.Ordering => GradeOrdering(question, input, config),
                _ => throw new BadRequestException($"Unsupported question type '{question.QuestionType}'."),
            };
        }

        private static QuestionGradeOutcome GradeSingleChoice(Question question, SubmittedAnswerInput input)
        {
            var selectedId = input.AnswerId
                ?? (input.SelectedAnswerIds is { Count: 1 } ? input.SelectedAnswerIds[0] : (int?)null);

            if (!selectedId.HasValue)
            {
                throw new BadRequestException("An answerId is required for single-choice and true/false questions.");
            }

            var answer = question.Answers.FirstOrDefault(candidate => candidate.Id == selectedId.Value)
                ?? throw new BadRequestException("Each answer must belong to its question in this quiz.");

            var isCorrect = answer.IsCorrect;
            var earnedPoints = isCorrect ? question.Points : 0m;
            var payload = JsonSerializer.Serialize(new { selectedAnswerId = answer.Id });
            return new QuestionGradeOutcome(isCorrect, earnedPoints, answer.Id, payload);
        }

        private static QuestionGradeOutcome GradeMultipleChoice(Question question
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

        private static QuestionGradeOutcome GradeFillInTheBlank(Question question
            , SubmittedAnswerInput input
            , QuestionGradingConfig config)
        {
            var rawText = input.TextAnswer ?? string.Empty;
            var candidate = config.TrimWhitespace ? rawText.Trim() : rawText;
            var comparison = config.CaseSensitive ? StringComparison.Ordinal : StringComparison.OrdinalIgnoreCase;

            var isCorrect = question.Answers
                .Where(answer => answer.IsCorrect)
                .Any(answer =>
                {
                    var expected = config.TrimWhitespace ? answer.Text.Trim() : answer.Text;
                    return string.Equals(candidate, expected, comparison);
                });

            var earnedPoints = isCorrect ? question.Points : 0m;
            var payload = JsonSerializer.Serialize(new { text = rawText });
            return new QuestionGradeOutcome(isCorrect, earnedPoints, null, payload);
        }

        private static QuestionGradeOutcome GradeMatching(Question question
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

        private static QuestionGradeOutcome GradeOrdering(Question question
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
