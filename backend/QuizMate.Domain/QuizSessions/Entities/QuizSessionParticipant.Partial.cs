using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.QuizSessions.Entities
{
    public partial class QuizSessionParticipant
    {
        public static QuizSessionParticipant Join(int sessionId, int userId, string connectionId, DateTime now) => new()
        {
            QuizSessionId = sessionId,
            UserId = userId,
            ConnectionId = connectionId,
            JoinedAt = now,
        };

        public static QuizSessionParticipant JoinAsGuest(int sessionId, Guid guestId, string guestName, string connectionId, DateTime now)
        {
            var trimmedName = guestName.Trim();
            if (string.IsNullOrEmpty(trimmedName) || trimmedName.Length > MaxGuestNameLength)
            {
                throw new BadRequestException($"Display name must be between 1 and {MaxGuestNameLength} characters.");
            }

            return new QuizSessionParticipant
            {
                QuizSessionId = sessionId,
                GuestId = guestId,
                GuestName = trimmedName,
                ConnectionId = connectionId,
                JoinedAt = now,
            };
        }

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

        public (QuizSessionAnswer Answer, int TimeBonus) AnswerQuestion(Question question, Answer answer, int? timeTaken, DateTime answeredAt)
        {
            var timeBonus = 0;
            if (answer.IsCorrect && timeTaken.HasValue)
            {
                var usedFraction = (double)Math.Clamp(timeTaken.Value, 0, AnswerTimeLimitSeconds) / AnswerTimeLimitSeconds;
                timeBonus = (int)Math.Round(question.Points * Math.Max(0, 0.5 - 0.5 * usedFraction));
            }

            var points = answer.IsCorrect ? question.Points + timeBonus : 0;
            var sessionAnswer = QuizSessionAnswer.Create(
                QuizSessionId,
                question.QuizId,
                Id,
                question.Id,
                answer.Id,
                answer.IsCorrect,
                points,
                TimeSpan.FromSeconds(Math.Max(0, timeTaken ?? 0)),
                answeredAt);
            Answers.Add(sessionAnswer);

            return (sessionAnswer, timeBonus);
        }
    }
}
