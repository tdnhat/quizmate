using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.QuizSessions.Entities
{
    public class QuizSessionAnswer : Entity
    {
        protected QuizSessionAnswer()
        {
        }

        public int QuizSessionId { get; private set; }
        /// <summary>The session's published copy. Foreign keys use it to keep the question inside that copy.</summary>
        public int QuizId { get; private set; }
        public int ParticipantId { get; private set; }
        public int QuestionId { get; private set; }
        public int AnswerId { get; private set; }
        public bool IsCorrect { get; private set; }
        public int PointsEarned { get; private set; }
        public DateTime SubmittedAt { get; private set; }
        public TimeSpan TimeTaken { get; private set; }

        public virtual QuizSessionParticipant Participant { get; protected set; } = null!;
        public virtual Question Question { get; protected set; } = null!;
        public virtual Answer Answer { get; protected set; } = null!;

        internal static QuizSessionAnswer Create(
            int quizSessionId,
            int quizId,
            int participantId,
            int questionId,
            int answerId,
            bool isCorrect,
            int pointsEarned,
            TimeSpan timeTaken,
            DateTime submittedAt) => new()
        {
            QuizSessionId = quizSessionId,
            QuizId = quizId,
            ParticipantId = participantId,
            QuestionId = questionId,
            AnswerId = answerId,
            IsCorrect = isCorrect,
            PointsEarned = pointsEarned,
            TimeTaken = timeTaken,
            SubmittedAt = submittedAt,
        };
    }
}
