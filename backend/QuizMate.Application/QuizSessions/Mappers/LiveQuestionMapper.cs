using QuizMate.Contracts.QuizSession;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Application.QuizSessions.Mappers
{
    internal static class LiveQuestionMapper
    {
        public static LiveQuestionDto Map(Question question, int index) => new()
        {
            QuestionIndex = index,
            QuestionId = question.Id,
            Text = question.Text,
            QuestionType = question.QuestionType,
            ImageUrl = question.ImageUrl,
            Answers = question.Answers.Select(a => new LiveAnswerDto { Id = a.Id, Text = a.Text }).ToList(),
        };
    }
}
