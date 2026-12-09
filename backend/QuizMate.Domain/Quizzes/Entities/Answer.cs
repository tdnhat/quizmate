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

        public virtual Question Question { get; protected set; } = null!;

        internal static Answer Create(AnswerDraft draft)
        {
            var answer = new Answer();
            answer.Update(draft);
            return answer;
        }

        internal void Update(AnswerDraft draft)
        {
            Text = draft.Text;
            IsCorrect = draft.IsCorrect;
            Explanation = draft.Explanation;
        }
    }
}
