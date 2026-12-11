using System.Text.Json;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Results.Grading
{
    internal sealed class FillInTheBlankQuestionGrader : IQuestionGrader
    {
        public IReadOnlyCollection<QuestionType> SupportedTypes => [QuestionType.FillInTheBlank];

        public QuestionGradeOutcome Grade(Question question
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
    }
}
