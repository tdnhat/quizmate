using System.Linq.Expressions;
using QuizMate.Domain.QuizSessions.Entities;

namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>Final standings shared by the results endpoint and session completion messages.</summary>
    public class QuizSessionResultResponse
    {
        public const int TopParticipantCount = 5;

        public int Id { get; set; }
        public int SessionId { get; set; }
        public int QuizId { get; set; }
        public string QuizTitle { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime? StartedAt { get; set; }
        public DateTime? CompletedAt { get; set; }
        public int TotalParticipants { get; set; }
        public List<QuizSessionParticipantResultResponse> Participants { get; set; } = [];
        public List<QuizSessionParticipantResultResponse> TopParticipants { get; set; } = [];

        public static Expression<Func<QuizSession, QuizSessionResultResponse>> GetSelection() =>
            session => new QuizSessionResultResponse
            {
                Id = session.Id,
                SessionId = session.Id,
                QuizId = session.QuizId,
                QuizTitle = session.Publication.Title,
                Status = session.Status.ToString(),
                StartedAt = session.StartedAt,
                CompletedAt = session.EndedAt,
                Participants = session.Participants
                    .Where(participant => participant.UserId == null || participant.UserId != session.HostId)
                    .OrderByDescending(participant => participant.Answers.Sum(answer => answer.PointsEarned))
                    .ThenBy(participant => participant.JoinedAt)
                    .ThenBy(participant => participant.Id)
                    .Select(participant => new QuizSessionParticipantResultResponse
                    {
                        ParticipantId = participant.Id,
                        UserId = participant.UserId ?? -participant.Id,
                        Username = participant.User != null ? (participant.User.UserName ?? string.Empty) : (participant.GuestName ?? string.Empty),
                        Score = participant.Answers.Sum(answer => answer.PointsEarned),
                        IsActive = participant.IsActive,
                        IsGuest = participant.UserId == null,
                    })
                    .ToList(),
            };
    }
}
