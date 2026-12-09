using QuizMate.Domain.Helpers;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Quiz
    {
        public static Quiz Create(int ownerId, string slug, QuizDetails details, IEnumerable<QuestionDraft> questions)
        {
            var quiz = new Quiz { AppUserId = ownerId };
            quiz.Update(slug, details);
            // A new quiz has no questions to match, so every draft gets a fresh id
            quiz.ReplaceQuestions(questions.Select(q => q with { Id = null }).ToList());
            return quiz;
        }

        /// <summary>Whether <paramref name="userId"/> owns the quiz. Owners and admins may change it.</summary>
        public bool IsOwnedBy(int userId) => AppUserId == userId;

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
                    Questions.Add(Question.Create(draft));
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
