namespace QuizMate.Domain.Entities
{
    public class QuizSessionParticipant
    {
        /// <summary>Answering after this many seconds earns no speed bonus.</summary>
        public const int AnswerTimeLimitSeconds = 30;

        public string Id { get; set; } = Guid.NewGuid().ToString();
        public string QuizSessionId { get; set; }
        public QuizSession QuizSession { get; set; }
        public string UserId { get; set; }
        public AppUser User { get; set; }
        public string ConnectionId { get; set; }
        public int Score { get; set; } = 0;
        public bool IsActive { get; set; } = true;
        public DateTime JoinedAt { get; set; } = DateTime.UtcNow;
        public DateTime? LeftAt { get; set; }

        public static QuizSessionParticipant Join(string sessionId, string userId, string connectionId, DateTime now) => new()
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
