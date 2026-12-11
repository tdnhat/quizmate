using System.Text.Json;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Grading
{
    internal sealed class SingleChoiceQuestionGrader : IQuestionGrader
    {
        public IReadOnlyCollection<QuestionType> SupportedTypes =>
            [QuestionType.SingleChoice, QuestionType.TrueFalse];

        public QuestionGradeOutcome Grade(Question question
            , SubmittedAnswerInput input
            , QuestionGradingConfig config)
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
    }
}
