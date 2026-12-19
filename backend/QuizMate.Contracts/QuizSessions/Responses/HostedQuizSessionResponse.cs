using System.Linq.Expressions;
using QuizMate.Domain.Enums;
using QuizSessionEntity = QuizMate.Domain.QuizSessions.Entities.QuizSession;

namespace QuizMate.Contracts.QuizSessions.Responses
{
    public class HostedQuizSessionResponse
    {
        public int Id { get; set; }
        public int QuizId { get; set; }
        public string QuizTitle { get; set; } = string.Empty;
        public string JoinCode { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public DateTime? StartedAt { get; set; }
        public DateTime? EndedAt { get; set; }

        public int ParticipantCount { get; set; }

        private static readonly Expression<Func<QuizSessionEntity, HostedQuizSessionResponse>> Selection = session => new HostedQuizSessionResponse
        {
            Id = session.Id,
            QuizId = session.QuizId,
            QuizTitle = session.Publication.Title,
            JoinCode = session.JoinCode,
            Status = session.Status.ToString(),
            CreatedAt = session.CreatedAt,
            StartedAt = session.StartedAt,
            EndedAt = session.EndedAt,
            ParticipantCount = session.Status == QuizSessionStatus.Completed
                ? session.Participants.Count
                : session.Participants.Count(participant => participant.IsActive),
        };

        public static Expression<Func<QuizSessionEntity, HostedQuizSessionResponse>> GetSelection() => Selection;
    }
}
