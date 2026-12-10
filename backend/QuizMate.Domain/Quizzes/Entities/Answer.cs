using QuizMate.Domain.Common;

namespace QuizMate.Domain.Quizzes.Entities
{
    public class Answer : Entity
    {
        protected Answer()
        {
        }

        public int QuestionId { get; private set; }
        public string Text { get; private set; } = string.Empty;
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
            IsCorrect = draft.IsCorrect;
            Explanation = draft.Explanation;
        }
    }
}
