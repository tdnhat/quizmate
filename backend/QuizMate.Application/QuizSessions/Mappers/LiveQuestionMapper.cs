using QuizMate.Contracts.QuizSessions.Responses;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Application.QuizSessions.Mappers
{
    internal static class LiveQuestionMapper
    {
        public static LiveQuestionResponse Map(Question question, int index) => new()
        {
            QuestionIndex = index,
            QuestionId = question.Id,
            Text = question.Text,
            QuestionType = question.QuestionType.ToString(),
            ImageUrl = question.ImageUrl,
            Answers = question.Answers.OrderBy(a => a.Index).Select(a => new LiveAnswerResponse { Id = a.Id, Text = a.Text }).ToList(),
        };
    }
}
