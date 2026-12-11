using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Grading;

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

        /// <summary>The seconds a participant has to answer the question: its own limit, else <see cref="AnswerTimeLimitSeconds"/>.</summary>
        public static int GetAnswerTimeLimitSeconds(Question question) =>
            question.TimeLimitSeconds ?? AnswerTimeLimitSeconds;

        /// <summary>
        /// Grades the submission with the question type's grader. Partial credit counts towards the score;
        /// the time bonus is added only to a fully correct answer.
        /// </summary>
        public (QuizSessionAnswer Answer, decimal BasePoints, decimal TimeBonus) AnswerQuestion(Question question
            , SubmittedAnswerInput input
            , int? timeTaken
            , DateTime answeredAt)
        {
            var outcome = QuestionGrader.Grade(question, input);

            var timeBonus = 0m;
            if (outcome.IsCorrect && timeTaken.HasValue)
            {
                var timeLimit = GetAnswerTimeLimitSeconds(question);
                var usedFraction = (double)Math.Clamp(timeTaken.Value, 0, timeLimit) / timeLimit;
                timeBonus = (decimal)Math.Round(question.Points * Math.Max(0, 0.5 - 0.5 * usedFraction));
            }

            var sessionAnswer = QuizSessionAnswer.Create(
                QuizSessionId,
                question.QuizId,
                Id,
                question.Id,
                outcome.SingleAnswerId,
                outcome.SubmittedPayloadJson,
                outcome.IsCorrect,
                outcome.EarnedPoints + timeBonus,
                TimeSpan.FromSeconds(Math.Max(0, timeTaken ?? 0)),
                answeredAt);
            Answers.Add(sessionAnswer);

            return (sessionAnswer, outcome.EarnedPoints, timeBonus);
        }
    }
}
