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
        public int QuizId { get; private set; }
        public int ParticipantId { get; private set; }
        public int QuestionId { get; private set; }

        /// <summary>The chosen answer for single-choice and true/false questions; null for the other question types.</summary>
        public int? AnswerId { get; private set; }

        /// <summary>What the participant submitted, as JSON in the shape the question's grader records.</summary>
        public string SubmittedPayload { get; private set; } = "{}";
        public bool IsCorrect { get; private set; }

        /// <summary>Graded points (partial credit included) plus any time bonus.</summary>
        public decimal EarnedPoints { get; private set; }
        public DateTime SubmittedAt { get; private set; }
        public TimeSpan TimeTaken { get; private set; }

        public virtual QuizSessionParticipant Participant { get; protected set; } = null!;
        public virtual Question Question { get; protected set; } = null!;
        public virtual Answer? Answer { get; protected set; }

        internal static QuizSessionAnswer Create(
            int quizSessionId,
            int quizId,
            int participantId,
            int questionId,
            int? answerId,
            string submittedPayload,
            bool isCorrect,
            decimal earnedPoints,
            TimeSpan timeTaken,
            DateTime submittedAt) => new()
        {
            QuizSessionId = quizSessionId,
            QuizId = quizId,
            ParticipantId = participantId,
            QuestionId = questionId,
            AnswerId = answerId,
            SubmittedPayload = submittedPayload,
            IsCorrect = isCorrect,
            EarnedPoints = earnedPoints,
            TimeTaken = timeTaken,
            SubmittedAt = submittedAt,
        };
    }
}
