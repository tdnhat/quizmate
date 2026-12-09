using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Quiz
    {
        public static Quiz Create(int ownerId, string slug, QuizDetails details, IEnumerable<QuestionDraft> questions)
        {
            var quiz = new Quiz { AppUserId = ownerId };
            quiz.Update(slug, details);
            quiz.ReplaceQuestions(questions.Select(q => q with { Id = null }).ToList());
            return quiz;
        }

        public bool IsOwnedBy(int userId) => AppUserId == userId;

        public void Update(string slug, QuizDetails details)
        {
            if (string.IsNullOrWhiteSpace(details.Title) || details.Title.Length > TitleMaxLength)
            {
                throw new BadRequestException($"A quiz title must have 1 to {TitleMaxLength} characters.");
            }

            if (details.PassingScore is < MinPassingScore or > MaxPassingScore)
            {
                throw new BadRequestException($"A passing score must be between {MinPassingScore} and {MaxPassingScore}.");
            }

            if (!Difficulties.Contains(details.Difficulty))
            {
                throw new BadRequestException($"A quiz difficulty must be one of: {string.Join(", ", Difficulties)}.");
            }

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

        public void UpdateRating(double averageRating)
        {
            if (averageRating is < 0 or > QuizReview.MaxRating)
            {
                throw new ArgumentOutOfRangeException(nameof(averageRating), averageRating,
                    $"A quiz rating must be between 0 and {QuizReview.MaxRating}.");
            }

            Rating = averageRating;
        }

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
