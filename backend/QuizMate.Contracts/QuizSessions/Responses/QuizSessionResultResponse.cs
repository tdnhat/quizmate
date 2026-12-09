using System.Linq.Expressions;
using QuizMate.Domain.QuizSessions.Entities;

namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>
    /// Final standings of a live session. Sent in the QuizSessionCompleted and QuizSessionEnded messages and
    /// returned by GET /api/quiz-sessions/{id}/results. Contains no entity references,
    /// so it serializes without reference cycles.
    /// </summary>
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
        public List<QuizSessionParticipantResultResponse> Participants { get; set; } = new();
        public List<QuizSessionParticipantResultResponse> TopParticipants { get; set; } = new();

        public static Expression<Func<QuizSession, QuizSessionResultResponse>> GetSelection() =>
            session => new QuizSessionResultResponse
            {
                Id = session.Id,
                SessionId = session.Id,
                QuizId = session.QuizId,
                QuizTitle = session.Quiz.Title,
                Status = session.Status,
                StartedAt = session.StartedAt,
                CompletedAt = session.EndedAt,
                Participants = session.Participants
                    .Where(participant => participant.UserId != session.HostId)
                    .OrderByDescending(participant => participant.Score)
                    .ThenBy(participant => participant.JoinedAt)
                    .Select(participant => new QuizSessionParticipantResultResponse
                    {
                        UserId = participant.UserId,
                        Username = participant.User.UserName ?? string.Empty,
                        Score = participant.Score,
                        IsActive = participant.IsActive,
                    })
                    .ToList(),
            };
    }
}
