using System.Linq.Expressions;
using QuizSessionEntity = QuizMate.Domain.QuizSessions.Entities.QuizSession;

namespace QuizMate.Contracts.QuizSessions.Responses
{
    public class QuizSessionJoinResponse
    {
        public int Id { get; set; }
        public int QuizId { get; set; }
        public string QuizTitle { get; set; } = string.Empty;
        public int HostId { get; set; }
        public string? HostName { get; set; }
        public string Status { get; set; } = string.Empty;

        private static readonly Expression<Func<QuizSessionEntity, QuizSessionJoinResponse>> Selection = session => new QuizSessionJoinResponse
        {
            Id = session.Id,
            QuizId = session.QuizId,
            QuizTitle = session.Publication.Title,
            HostId = session.HostId,
            HostName = session.Host.UserName,
            Status = session.Status.ToString(),
        };

        public static Expression<Func<QuizSessionEntity, QuizSessionJoinResponse>> GetSelection() => Selection;
    }
}
