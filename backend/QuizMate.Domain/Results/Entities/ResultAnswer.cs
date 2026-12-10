using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Results.Entities
{
    public class ResultAnswer : Entity
    {
        protected ResultAnswer()
        {
        }

        public int ResultId { get; private set; }
        /// <summary>The result's published copy. Foreign keys use it to keep the question inside that copy.</summary>
        public int QuizId { get; private set; }
        public int QuestionId { get; private set; }
        public int? AnswerId { get; private set; }
        public string SubmittedPayload { get; private set; } = "{}";
        public bool IsCorrect { get; private set; }
        public decimal EarnedPoints { get; private set; }

        public virtual Result Result { get; protected set; } = null!;
        public virtual Question Question { get; protected set; } = null!;
        public virtual Answer? Answer { get; protected set; }

        internal static ResultAnswer Create(int quizId, int questionId, int? answerId, string submittedPayload) => new()
        {
            QuizId = quizId,
            QuestionId = questionId,
            AnswerId = answerId,
            SubmittedPayload = submittedPayload,
        };

        internal void ApplyGrade(bool isCorrect, decimal earnedPoints)
        {
            IsCorrect = isCorrect;
            EarnedPoints = earnedPoints;
        }
    }
}
