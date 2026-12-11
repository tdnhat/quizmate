using System.Text.Json;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Grading
{
    internal sealed class FillInTheBlankQuestionGrader : IQuestionGrader
    {
        public IReadOnlyCollection<QuestionType> SupportedTypes => [QuestionType.FillInTheBlank];

        public QuestionGradeOutcome Grade(Question question
            , SubmittedAnswerInput input
            , QuestionGradingConfig config)
        {
            var rawText = input.TextAnswer ?? string.Empty;
            var candidate = config.NormalizeText(rawText);
            var comparison = config.TextComparison;

            var isCorrect = question.Answers
                .Where(answer => answer.IsCorrect)
                .Any(answer => string.Equals(candidate, config.NormalizeText(answer.Text), comparison));

            var earnedPoints = isCorrect ? question.Points : 0m;
            var payload = JsonSerializer.Serialize(new { text = rawText });
            return new QuestionGradeOutcome(isCorrect, earnedPoints, null, payload);
        }
    }
}
