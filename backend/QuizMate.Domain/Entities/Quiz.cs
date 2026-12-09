using QuizMate.Domain.Common;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using System.Threading.Tasks;
using QuizMate.Domain.Helpers;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Entities
{
    [Table("Quizzes")]
    public class Quiz : IAuditableEntity
    {
        public int Id { get; set; }
        public string Title { get; private set; } = string.Empty;
        public string? Description { get; private set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public int AppUserId { get; private set; } // Owner of the quiz
        public int CategoryId { get; private set; }
        public string Slug { get; private set; } = string.Empty;
        public string? Thumbnail { get; private set; }
        public int? TimeMinutes { get; private set; }
        public int QuestionCount { get; private set; }
        /// <summary>The mean rating of the quiz's reviews, or 0 when it has none.</summary>
        public double Rating { get; private set; } = 0;
        public int Completions { get; private set; }
        public string Difficulty { get; private set; } = "Beginner";
        public int PassingScore { get; private set; } = 0;
        public bool IsPublic { get; private set; } = true;
        public AppUser AppUser { get; set; } = null!;
        public Category Category { get; set; } = null!;
        public List<string> Tags { get; private set; } = new List<string>();
        public List<Question> Questions { get; private set; } = new List<Question>();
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

        /// <summary>Stores the mean of the quiz's review ratings; 0 means the quiz has no reviews.</summary>
        public void UpdateRating(double averageRating)
        {
            if (averageRating is < 0 or > QuizReview.MaxRating)
            {
                throw new ArgumentOutOfRangeException(nameof(averageRating), averageRating,
                    $"A quiz rating must be between 0 and {QuizReview.MaxRating}.");
            }
            Rating = averageRating;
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
    }
}