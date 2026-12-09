namespace QuizMate.Domain.Entities
{
    public class QuizSessionParticipant
    {
        /// <summary>Answering after this many seconds earns no speed bonus.</summary>
        public const int AnswerTimeLimitSeconds = 30;

        public int Id { get; set; }
        public int QuizSessionId { get; private set; }
        public QuizSession QuizSession { get; set; } = null!;
        public int UserId { get; private set; }
        public AppUser User { get; set; } = null!;
        public string ConnectionId { get; private set; } = string.Empty;
        public int Score { get; private set; } = 0;
        public bool IsActive { get; private set; } = true;
        public DateTime JoinedAt { get; private set; } = DateTime.UtcNow;
        public DateTime? LeftAt { get; private set; }

        public static QuizSessionParticipant Join(int sessionId, int userId, string connectionId, DateTime now) => new()
        {
            QuizSessionId = sessionId,
            UserId = userId,
            ConnectionId = connectionId,
            JoinedAt = now,
        };

        /// <summary>Joining again from a new connection makes the participant active again.</summary>
        public void Rejoin(string connectionId, DateTime now)
        {
            ConnectionId = connectionId;
            JoinedAt = now;
            IsActive = true;
            LeftAt = null;
        }

        public void Leave(DateTime now)
        {
            IsActive = false;
            LeftAt = now;
        }

        /// <summary>
        /// Scores an answer to <paramref name="question"/>. A correct answer earns the question's points plus a speed
        /// bonus of up to 50% (rounded), falling to 0% at <see cref="AnswerTimeLimitSeconds"/>.
        /// </summary>
        public (QuizSessionAnswer Answer, int TimeBonus) AnswerQuestion(Question question, Answer answer, int? timeTaken)
        {
            var timeBonus = 0;
            if (answer.IsCorrect && timeTaken.HasValue)
            {
                var usedFraction = (double)Math.Clamp(timeTaken.Value, 0, AnswerTimeLimitSeconds) / AnswerTimeLimitSeconds;
                timeBonus = (int)Math.Round(question.Points * Math.Max(0, 0.5 - 0.5 * usedFraction));
            }

            var points = answer.IsCorrect ? question.Points + timeBonus : 0;
            Score += points;
            return (new QuizSessionAnswer
            {
                QuizSessionId = QuizSessionId,
                ParticipantId = Id,
                QuestionId = question.Id,
                AnswerId = answer.Id,
                IsCorrect = answer.IsCorrect,
                PointsEarned = points,
                TimeTaken = TimeSpan.FromSeconds(Math.Max(0, timeTaken ?? 0)),
            }, timeBonus);
        }
    }
}
