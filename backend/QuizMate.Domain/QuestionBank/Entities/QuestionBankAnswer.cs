using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.QuestionBank.Entities
{
    public class QuestionBankAnswer : Entity
    {
        protected QuestionBankAnswer()
        {
        }

        public int QuestionBankItemId { get; private set; }
        public string Text { get; private set; } = string.Empty;
        public string? MatchText { get; private set; }
        public int? OrderIndex { get; private set; }
        public bool IsCorrect { get; private set; }
        public string? Explanation { get; private set; }
        public int Index { get; private set; }

        public virtual QuestionBankItem QuestionBankItem { get; protected set; } = null!;

        internal static QuestionBankAnswer Create(AnswerDraft draft, int index) => new()
        {
            Index = index,
            Text = draft.Text ?? string.Empty,
            MatchText = string.IsNullOrWhiteSpace(draft.MatchText) ? null : draft.MatchText.Trim(),
            OrderIndex = draft.OrderIndex,
            IsCorrect = draft.IsCorrect,
            Explanation = string.IsNullOrWhiteSpace(draft.Explanation) ? null : draft.Explanation.Trim(),
        };
    }
}
