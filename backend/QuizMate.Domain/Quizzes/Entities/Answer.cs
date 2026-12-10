using QuizMate.Domain.Common;

namespace QuizMate.Domain.Quizzes.Entities
{
    public class Answer : Entity
    {
        public const int MatchTextMaxLength = 500;

        protected Answer()
        {
        }

        public int QuestionId { get; private set; }
        public string Text { get; private set; } = string.Empty;
        public string? MatchText { get; private set; }
        public int? OrderIndex { get; private set; }
        public bool IsCorrect { get; private set; }
        public string? Explanation { get; private set; }
        /// <summary>Zero-based place of the answer in its question.</summary>
        public int Index { get; private set; }

        public virtual Question Question { get; protected set; } = null!;

        internal static Answer Create(AnswerDraft draft, int index)
        {
            var answer = new Answer();
            answer.Update(draft, index);
            return answer;
        }

        internal void Update(AnswerDraft draft, int index)
        {
            Index = index;
            Text = draft.Text ?? string.Empty;
            MatchText = string.IsNullOrWhiteSpace(draft.MatchText) ? null : draft.MatchText.Trim();
            OrderIndex = draft.OrderIndex;
            IsCorrect = draft.IsCorrect;
            Explanation = draft.Explanation;
        }
    }
}
