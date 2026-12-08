using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace QuizMate.Domain.Entities
{
    public class Question
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();
        public string Text { get; set; } = string.Empty;
        public string QuestionType { get; set; } = "multiple-choice"; // multiple-choice, true-false
        public int Points { get; set; } = 1;
        public string? ImageUrl { get; set; }
        public string? Explanation { get; set; }
        public string QuizId { get; set; }
        public Quiz Quiz { get; set; }
        public List<Answer> Answers { get; set; } = new List<Answer>();

        /// <summary>Replaces the question's fields and makes its answers match the draft (same rules as <see cref="Quiz.ReplaceQuestions"/>).</summary>
        public void Update(QuestionDraft draft)
        {
            Text = draft.Text;
            QuestionType = draft.QuestionType;
            Points = draft.Points;
            ImageUrl = draft.ImageUrl;
            Explanation = draft.Explanation;

            var keep = draft.Answers.Where(a => !string.IsNullOrEmpty(a.Id)).Select(a => a.Id).ToHashSet();
            Answers.RemoveAll(a => !keep.Contains(a.Id));

            foreach (var answerDraft in draft.Answers)
            {
                var existing = string.IsNullOrEmpty(answerDraft.Id) ? null : Answers.FirstOrDefault(a => a.Id == answerDraft.Id);
                if (existing == null)
                {
                    existing = new Answer { Id = string.IsNullOrEmpty(answerDraft.Id) ? Guid.NewGuid().ToString() : answerDraft.Id, QuestionId = Id };
                    Answers.Add(existing);
                }
                existing.Text = answerDraft.Text;
                existing.IsCorrect = answerDraft.IsCorrect;
                existing.Explanation = answerDraft.Explanation;
            }
        }
    }
}