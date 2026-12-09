using QuizMate.Domain.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.QuizSessions.Entities
{
    public class QuizSessionParticipant : Entity
    {
        /// <summary>Answering after this many seconds earns no speed bonus.</summary>
        public const int AnswerTimeLimitSeconds = 30;

        protected QuizSessionParticipant()
        {
        }

        public int QuizSessionId { get; private set; }
        public int UserId { get; private set; }
        public string ConnectionId { get; private set; } = string.Empty;
        public int Score { get; private set; } = 0;
        public bool IsActive { get; private set; } = true;
        public DateTime JoinedAt { get; private set; }
        public DateTime? LeftAt { get; private set; }

        public virtual QuizSession QuizSession { get; protected set; } = null!;
        public virtual AppUser User { get; protected set; } = null!;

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
        public (QuizSessionAnswer Answer, int TimeBonus) AnswerQuestion(Question question, Answer answer, int? timeTaken, DateTime answeredAt)
        {
            var timeBonus = 0;
            if (answer.IsCorrect && timeTaken.HasValue)
            {
                var usedFraction = (double)Math.Clamp(timeTaken.Value, 0, AnswerTimeLimitSeconds) / AnswerTimeLimitSeconds;
                timeBonus = (int)Math.Round(question.Points * Math.Max(0, 0.5 - 0.5 * usedFraction));
            }

            var points = answer.IsCorrect ? question.Points + timeBonus : 0;
            Score += points;
            var sessionAnswer = QuizSessionAnswer.Create(
                QuizSessionId,
                Id,
                question.Id,
                answer.Id,
                answer.IsCorrect,
                points,
                TimeSpan.FromSeconds(Math.Max(0, timeTaken ?? 0)),
                answeredAt);
            return (sessionAnswer, timeBonus);
        }
    }
}
