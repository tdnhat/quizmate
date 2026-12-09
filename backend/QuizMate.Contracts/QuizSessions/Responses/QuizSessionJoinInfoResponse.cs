using System.Linq.Expressions;
using QuizSessionEntity = QuizMate.Domain.QuizSessions.Entities.QuizSession;

namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>Response of GET /api/quiz-sessions/join/{joinCode}.</summary>
    public class QuizSessionJoinInfoResponse
    {
        public int Id { get; set; }
        public int QuizId { get; set; }
        public string QuizTitle { get; set; } = string.Empty;
        public int HostId { get; set; }
        public string? HostName { get; set; }
        public string Status { get; set; } = string.Empty;

        private static readonly Expression<Func<QuizSessionEntity, QuizSessionJoinInfoResponse>> Selection = session => new QuizSessionJoinInfoResponse
        {
            Id = session.Id,
            QuizId = session.QuizId,
            QuizTitle = session.Quiz.Title,
            HostId = session.HostId,
            HostName = session.Host.UserName,
            Status = session.Status,
        };

        public static Expression<Func<QuizSessionEntity, QuizSessionJoinInfoResponse>> GetSelection() => Selection;
    }
}
