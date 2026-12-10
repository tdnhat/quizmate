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
        public int AnswerId { get; private set; }
        public bool IsCorrect { get; private set; }
        public int EarnedPoints { get; private set; }

        public virtual Result Result { get; protected set; } = null!;
        public virtual Question Question { get; protected set; } = null!;
        public virtual Answer Answer { get; protected set; } = null!;

        internal static ResultAnswer Create(int quizId, int questionId, int answerId) => new()
        {
            QuizId = quizId,
            QuestionId = questionId,
            AnswerId = answerId,
        };

        internal void Grade(Answer selectedAnswer, int points)
        {
            IsCorrect = selectedAnswer.IsCorrect;
            EarnedPoints = IsCorrect ? points : 0;
        }
    }
}
