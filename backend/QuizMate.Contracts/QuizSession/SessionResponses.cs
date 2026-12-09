using System.Linq.Expressions;
using QuizSessionEntity = QuizMate.Domain.Entities.QuizSession;

namespace QuizMate.Contracts.QuizSession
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
    }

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
        public List<SessionParticipantDto> Participants { get; set; } = new();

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
            Participants = session.Participants.Where(participant => participant.IsActive).Select(participant => new SessionParticipantDto
            {
                UserId = participant.UserId,
                Username = participant.User.UserName,
                Score = participant.Score,
                JoinedAt = participant.JoinedAt,
            }).ToList(),
        };

        public static Expression<Func<QuizSessionEntity, QuizSessionDetailsResponse>> GetSelection() => Selection;
    }

    public class SessionParticipantDto
    {
        public int UserId { get; set; }
        public string? Username { get; set; }
        public int Score { get; set; }
        public DateTime JoinedAt { get; set; }
    }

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

    /// <summary>An item of GET /api/quiz-sessions/my-sessions.</summary>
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
            QuizTitle = session.Quiz.Title,
            JoinCode = session.JoinCode,
            Status = session.Status,
            CreatedAt = session.CreatedAt,
            StartedAt = session.StartedAt,
            EndedAt = session.EndedAt,
            ParticipantCount = session.Participants.Count(participant => participant.IsActive),
        };

        public static Expression<Func<QuizSessionEntity, HostedQuizSessionResponse>> GetSelection() => Selection;
    }

    /// <summary>Message of QuizSessionParticipantJoined, and the participant in the join response.</summary>
    public class ParticipantJoinedDto
    {
        public int UserId { get; set; }
        public string Username { get; set; } = string.Empty;
        public int Score { get; set; }
        public bool IsActive { get; set; }
        public DateTime JoinedAt { get; set; }
    }

    /// <summary>Message of QuizSessionParticipantLeft.</summary>
    public class ParticipantLeftDto
    {
        public int UserId { get; set; }
        public string? Username { get; set; }
        public DateTime? LeftAt { get; set; }
    }

    /// <summary>Message of QuizSessionQuestionStarted, and the late joiner's current question. Answers do not say which one is correct.</summary>
    public class LiveQuestionDto
    {
        public int QuestionIndex { get; set; }
        public int QuestionId { get; set; }
        public string Text { get; set; } = string.Empty;
        public string QuestionType { get; set; } = string.Empty;
        public string? ImageUrl { get; set; }
        public List<LiveAnswerDto> Answers { get; set; } = new();
    }

    public class LiveAnswerDto
    {
        public int Id { get; set; }
        public string Text { get; set; } = string.Empty;
    }

    /// <summary>Response of POST /api/quiz-sessions/{id}/answers, for the player who answered.</summary>
    public class AnswerResultDto
    {
        public bool IsCorrect { get; set; }
        public int Points { get; set; }
        public int BasePoints { get; set; }
        public int TimeBonus { get; set; }
        public int? TimeTaken { get; set; }
        public int NewScore { get; set; }
    }

    /// <summary>Message of QuizSessionScoreUpdated, sent to the whole session.</summary>
    public class ScoreUpdateDto
    {
        public int UserId { get; set; }
        public int Score { get; set; }
        public int LastPoints { get; set; }
        public int? TimeTaken { get; set; }
    }
}
