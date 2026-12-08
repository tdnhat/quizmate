namespace QuizMate.Contracts.QuizSession
{
    /// <summary>Response of POST /api/quiz-sessions.</summary>
    public class QuizSessionCreatedDto
    {
        public string Id { get; set; } = string.Empty;
        public string QuizId { get; set; } = string.Empty;
        public string QuizTitle { get; set; } = string.Empty;
        public string HostId { get; set; } = string.Empty;
        public string HostName { get; set; } = string.Empty;
        public string JoinCode { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
    }

    /// <summary>Response of GET /api/quiz-sessions/{id}: the session with its active participants.</summary>
    public class QuizSessionDetailsDto
    {
        public string Id { get; set; } = string.Empty;
        public string QuizId { get; set; } = string.Empty;
        public string QuizTitle { get; set; } = string.Empty;
        public string HostId { get; set; } = string.Empty;
        public string? HostName { get; set; }
        public string JoinCode { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public DateTime? StartedAt { get; set; }
        public DateTime? EndedAt { get; set; }
        public int CurrentQuestionIndex { get; set; }
        public List<SessionParticipantDto> Participants { get; set; } = new();
    }

    public class SessionParticipantDto
    {
        public string UserId { get; set; } = string.Empty;
        public string? Username { get; set; }
        public int Score { get; set; }
        public DateTime JoinedAt { get; set; }
    }

    /// <summary>Response of GET /api/quiz-sessions/join/{joinCode}.</summary>
    public class QuizSessionJoinInfoDto
    {
        public string Id { get; set; } = string.Empty;
        public string QuizId { get; set; } = string.Empty;
        public string QuizTitle { get; set; } = string.Empty;
        public string HostId { get; set; } = string.Empty;
        public string? HostName { get; set; }
        public string Status { get; set; } = string.Empty;
    }

    /// <summary>An item of GET /api/quiz-sessions/my-sessions.</summary>
    public class HostedQuizSessionDto
    {
        public string Id { get; set; } = string.Empty;
        public string QuizId { get; set; } = string.Empty;
        public string QuizTitle { get; set; } = string.Empty;
        public string JoinCode { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public DateTime? StartedAt { get; set; }
        public DateTime? EndedAt { get; set; }
        public int ParticipantCount { get; set; }
    }

    /// <summary>SignalR "participantJoined" payload.</summary>
    public class ParticipantJoinedDto
    {
        public string UserId { get; set; } = string.Empty;
        public string Username { get; set; } = string.Empty;
        public int Score { get; set; }
        public bool IsActive { get; set; }
        public DateTime JoinedAt { get; set; }
    }

    /// <summary>SignalR "participantLeft" payload.</summary>
    public class ParticipantLeftDto
    {
        public string UserId { get; set; } = string.Empty;
        public string? Username { get; set; }
        public DateTime? LeftAt { get; set; }
    }

    /// <summary>SignalR "newQuestion" and "currentQuestion" payload. Answers do not say which one is correct.</summary>
    public class LiveQuestionDto
    {
        public int QuestionIndex { get; set; }
        public string QuestionId { get; set; } = string.Empty;
        public string Text { get; set; } = string.Empty;
        public string QuestionType { get; set; } = string.Empty;
        public string? ImageUrl { get; set; }
        public List<LiveAnswerDto> Answers { get; set; } = new();
    }

    public class LiveAnswerDto
    {
        public string Id { get; set; } = string.Empty;
        public string Text { get; set; } = string.Empty;
    }

    /// <summary>SignalR "answerResult" payload, sent to the player who answered.</summary>
    public class AnswerResultDto
    {
        public bool IsCorrect { get; set; }
        public int Points { get; set; }
        public int BasePoints { get; set; }
        public int TimeBonus { get; set; }
        public int? TimeTaken { get; set; }
        public int NewScore { get; set; }
    }

    /// <summary>SignalR "scoreUpdate" payload, sent to the whole session.</summary>
    public class ScoreUpdateDto
    {
        public string UserId { get; set; } = string.Empty;
        public int Score { get; set; }
        public int LastPoints { get; set; }
        public int? TimeTaken { get; set; }
    }
}
