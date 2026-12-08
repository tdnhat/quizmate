using QuizMate.Domain.Common;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using System.Threading.Tasks;
using QuizMate.Domain.Helpers;

namespace QuizMate.Domain.Entities
{
    [Table("Quizzes")]
    public class Quiz : IAuditableEntity
    {
        public int Id { get; set; }
        public string Title { get; set; }
        public string? Description { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public int AppUserId { get; set; } // Owner of the quiz
        public int CategoryId { get; set; }
        public string Slug { get; set; }
        public string? Thumbnail { get; set; }
        public int? TimeMinutes { get; set; }
        public int QuestionCount { get; set; }
        public double Rating { get; set; } = 0;
        public int Completions { get; set; } = 0;
        public string Difficulty { get; set; } = "Beginner";
        public int PassingScore { get; set; } = 0;
        public bool IsPublic { get; set; } = true;
        public AppUser AppUser { get; set; }
        public Category Category { get; set; }
        public List<string> Tags { get; set; } = new List<string>();
        public List<Question> Questions { get; set; } = new List<Question>();
        public List<Result> Results { get; set; } = new List<Result>();

        public static Quiz Create(int ownerId, string slug, QuizDetails details, IEnumerable<QuestionDraft> questions)
        {
            var quiz = new Quiz { AppUserId = ownerId };
            quiz.Update(slug, details);
            // A new quiz has no questions to match, so every draft gets a fresh id
            quiz.ReplaceQuestions(questions.Select(q => q with { Id = null }).ToList());
            return quiz;
        }

        /// <summary>Replaces the editable fields. The owner never changes, even when an admin edits the quiz.</summary>
        public void Update(string slug, QuizDetails details)
        {
            Title = details.Title;
            Slug = slug;
            Description = details.Description;
            CategoryId = details.CategoryId;
            Thumbnail = details.Thumbnail;
            TimeMinutes = details.TimeMinutes;
            Difficulty = details.Difficulty;
            PassingScore = details.PassingScore;
            IsPublic = details.IsPublic;
            Tags = details.Tags;
        }

        /// <summary>
        /// Makes the questions match <paramref name="drafts"/>: questions missing from the drafts are removed,
        /// drafts with the id of one of this quiz's questions update it, and the rest are added with a new id.
        /// </summary>
        public void ReplaceQuestions(IReadOnlyList<QuestionDraft> drafts)
        {
            var keep = drafts.Where(d => d.Id.HasValue).Select(d => d.Id!.Value).ToHashSet();
            Questions.RemoveAll(q => !keep.Contains(q.Id));

            foreach (var draft in drafts)
            {
                var existing = draft.Id.HasValue ? Questions.FirstOrDefault(q => q.Id == draft.Id) : null;
                if (existing == null)
                {
                    var question = new Question();
                    question.Update(draft);
                    Questions.Add(question);
                }
                else
                {
                    existing.Update(draft);
                }
            }
            QuestionCount = drafts.Count;
        }

        /// <summary>Counts a submitted attempt.</summary>
        public void RecordCompletion() => Completions++;
    }
}