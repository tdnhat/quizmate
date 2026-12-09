using System.Linq.Expressions;
using QuizSessionEntity = QuizMate.Domain.QuizSessions.Entities.QuizSession;

namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>Response of GET /api/quiz-sessions/{id}: the session with its active participants.</summary>
    public class QuizSessionDetailsResponse
    {
        public int Id { get; set; }
        public int QuizId { get; set; }
        public string QuizTitle { get; set; } = string.Empty;
        public int HostId { get; set; }
        public string? HostName { get; set; }
        public string JoinCode { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public DateTime? StartedAt { get; set; }
        public DateTime? EndedAt { get; set; }
        public int CurrentQuestionIndex { get; set; }
        public List<SessionParticipantResponse> Participants { get; set; } = new();

        private static readonly Expression<Func<QuizSessionEntity, QuizSessionDetailsResponse>> Selection = session => new QuizSessionDetailsResponse
        {
            Id = session.Id,
            QuizId = session.QuizId,
            QuizTitle = session.Quiz.Title,
            HostId = session.HostId,
            HostName = session.Host.UserName,
            JoinCode = session.JoinCode,
            Status = session.Status,
            CreatedAt = session.CreatedAt,
            StartedAt = session.StartedAt,
            EndedAt = session.EndedAt,
            CurrentQuestionIndex = session.CurrentQuestionIndex,
            Participants = session.Participants.Where(participant => participant.IsActive).Select(participant => new SessionParticipantResponse
            {
                UserId = participant.UserId,
                Username = participant.User.UserName,
                Score = participant.Score,
                JoinedAt = participant.JoinedAt,
            }).ToList(),
        };

        public static Expression<Func<QuizSessionEntity, QuizSessionDetailsResponse>> GetSelection() => Selection;
    }
}
