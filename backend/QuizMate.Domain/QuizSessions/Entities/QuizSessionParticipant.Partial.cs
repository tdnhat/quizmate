using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.QuizSessions.Entities
{
    public partial class QuizSessionParticipant
    {
        public const string AlreadyAnsweredMessage = "You have already answered this question";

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
