using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Question : Entity
    {
        public const int MinAnswers = 2;

        protected Question()
        {
        }

        public string Text { get; private set; } = string.Empty;
        public QuestionType QuestionType { get; private set; } = QuestionType.SingleChoice;
        public int Points { get; private set; } = 1;
        public string? ImageUrl { get; private set; }
        public string? Explanation { get; private set; }
        public int QuizId { get; private set; }
        /// <summary>Zero-based place of the question in its quiz.</summary>
        public int Index { get; private set; }

        public virtual Quiz Quiz { get; protected set; } = null!;
        public virtual List<Answer> Answers { get; protected set; } = [];
    }
}
