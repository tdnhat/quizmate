using System.Linq.Expressions;
using QuizMate.Domain.QuizSessions.Entities;

namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>Response of POST /api/quiz-sessions.</summary>
    public class CreateQuizSessionResponse
    {
        public int Id { get; set; }
        public int QuizId { get; set; }
        public string QuizTitle { get; set; } = string.Empty;
        public int HostId { get; set; }
        public string HostName { get; set; } = string.Empty;
        public string JoinCode { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }

        public static Expression<Func<QuizSession, CreateQuizSessionResponse>> GetSelection(string hostName) =>
            session => new CreateQuizSessionResponse
            {
                Id = session.Id,
                QuizId = session.QuizId,
                QuizTitle = session.Quiz.Title,
                HostId = session.HostId,
                HostName = hostName,
                JoinCode = session.JoinCode,
                Status = session.Status,
                CreatedAt = session.CreatedAt,
            };
    }
}
