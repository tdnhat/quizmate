using System.Linq.Expressions;
using QuizMate.Domain.Enums;
using QuizSessionEntity = QuizMate.Domain.QuizSessions.Entities.QuizSession;

namespace QuizMate.Contracts.QuizSessions.Responses
{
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

        /// <summary>Questions in the publication the session plays, which can differ from the current draft.</summary>
        public int QuestionCount { get; set; }

        public List<SessionParticipantResponse> Participants { get; set; } = [];

        private static readonly Expression<Func<QuizSessionEntity, QuizSessionDetailsResponse>> Selection = session => new QuizSessionDetailsResponse
        {
            Id = session.Id,
            QuizId = session.QuizId,
            QuizTitle = session.Publication.Title,
            HostId = session.HostId,
            HostName = session.Host.UserName,
            JoinCode = session.JoinCode,
            Status = session.Status.ToString(),
            CreatedAt = session.CreatedAt,
            StartedAt = session.StartedAt,
            EndedAt = session.EndedAt,
            CurrentQuestionIndex = session.CurrentQuestionIndex,
            QuestionCount = session.Publication.Questions.Count,
            Participants = session.Participants
                .Where(participant => session.Status == QuizSessionStatus.Completed || participant.IsActive)
                .Select(participant => new SessionParticipantResponse
            {
                ParticipantId = participant.Id,
                UserId = participant.UserId ?? -participant.Id,
                Username = participant.User != null ? participant.User.UserName : participant.GuestName,
                Score = participant.Answers.Sum(answer => answer.EarnedPoints),
                IsGuest = participant.UserId == null,
                JoinedAt = participant.JoinedAt,
            }).ToList(),
        };

        public static Expression<Func<QuizSessionEntity, QuizSessionDetailsResponse>> GetSelection() => Selection;
    }
}
