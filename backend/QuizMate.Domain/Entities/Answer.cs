using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace QuizMate.Domain.Entities
{
    public class Answer
    {
        public int Id { get; set; }
        public int QuestionId { get; set; }
        public string Text { get; private set; } = string.Empty;
        public bool IsCorrect { get; private set; }
        public string? Explanation { get; private set; }
        public Question Question { get; set; } = null!;

        internal void Update(AnswerDraft draft)
        {
            Text = draft.Text;
            IsCorrect = draft.IsCorrect;
            Explanation = draft.Explanation;
        }
    }
}