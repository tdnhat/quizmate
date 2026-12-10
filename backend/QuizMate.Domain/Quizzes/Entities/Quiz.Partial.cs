using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Quiz
    {
        public static Quiz Create(int ownerId
            , string slug
            , QuizDetails details
            , IEnumerable<QuestionDraft> questions
            , DateTime utcNow
            , bool publishImmediately = true)
        {
            var quiz = new Quiz { AppUserId = ownerId };
            quiz.Update(slug, details);
            quiz.ReplaceQuestions(questions.Select(q => q with { Id = null }).ToList(), strictValidation: publishImmediately);
            if (publishImmediately)
            {
                quiz.Publish(utcNow);
            }
            else
            {
                quiz.Status = QuizStatus.Draft;
            }
            return quiz;
        }

        public bool IsOwnedBy(int userId) => AppUserId == userId;

        public void Update(string slug, QuizDetails details)
        {
            EnsureValidDetails(details);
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

        private static void EnsureValidDetails(QuizDetails details)
        {
            if (string.IsNullOrWhiteSpace(details.Title) || details.Title.Length > TitleMaxLength)
            {
                throw new BadRequestException($"A quiz title must have 1 to {TitleMaxLength} characters.");
            }

            if (details.PassingScore is < MinPassingScore or > MaxPassingScore)
            {
                throw new BadRequestException($"A passing score must be between {MinPassingScore} and {MaxPassingScore}.");
            }

            if (details.TimeMinutes < 0)
            {
                throw new BadRequestException("A time limit cannot be negative.");
            }
        }

        public void ReplaceQuestions(IReadOnlyList<QuestionDraft> drafts, bool strictValidation = true)
        {
            var keep = drafts.Where(d => d.Id.HasValue).Select(d => d.Id!.Value).ToHashSet();
            Questions.RemoveAll(q => !keep.Contains(q.Id));

            // The request order becomes the stored order.
            for (var index = 0; index < drafts.Count; index++)
            {
                var draft = drafts[index];
                var existing = draft.Id.HasValue ? Questions.FirstOrDefault(q => q.Id == draft.Id) : null;
                if (existing == null)
                {
                    Questions.Add(Question.Create(draft, index, strictValidation));
                }
                else
                {
                    existing.Update(draft, index, strictValidation);
                }
            }
        }

        public void SaveDraft(string slug, QuizDetails details, IReadOnlyList<QuestionDraft> drafts, DateTime utcNow)
        {
            if (Status == QuizStatus.Draft)
            {
                Update(slug, details);
                ReplaceQuestions(drafts, strictValidation: false);
            }
            else
            {
                EnsureValidDetails(details);
                PendingDraft = new QuizDraft(details.Title, details.Description, details.Thumbnail, details.TimeMinutes
                    , details.Difficulty, details.PassingScore, details.IsPublic, details.Tags, drafts);
                DraftCategoryId = details.CategoryId;
                DraftImageUrls = drafts.Select(question => question.ImageUrl)
                    .Append(details.Thumbnail)
                    .OfType<string>()
                    .Where(url => !string.IsNullOrWhiteSpace(url))
                    .Distinct(StringComparer.Ordinal)
                    .ToArray();
            }
            SetUpdatedAt(utcNow);
        }

        public void ApplyDraft(string slug)
        {
            if (PendingDraft is not { } draft || DraftCategoryId is not int categoryId)
            {
                return;
            }

            Update(slug, draft.GetDetails(categoryId));
            ReplaceQuestions(draft.Questions);
            ClearPendingDraft();
        }

        public void ClearPendingDraft()
        {
            PendingDraft = null;
            DraftCategoryId = null;
            DraftImageUrls = [];
        }

        public void Publish(DateTime utcNow)
        {
            if (Questions.Count == 0)
            {
                throw new BadRequestException("A quiz must have at least one question before publishing.");
            }

            foreach (var question in Questions)
            {
                question.EnsurePublishable();
            }

            Status = QuizStatus.Published;
            PublishedAt ??= utcNow;
        }

        public void Archive() => Status = QuizStatus.Archived;

        public void SetVisibility(bool isPublic)
        {
            IsPublic = isPublic;
            if (PendingDraft is { } draft)
            {
                PendingDraft = draft with { IsPublic = isPublic };
            }
        }

        public Quiz Duplicate(int newOwnerId, string newSlug)
        {
            const string copySuffix = " (Copy)";
            var maxBaseLength = TitleMaxLength - copySuffix.Length;
            var baseTitle = Title.Length > maxBaseLength ? Title[..maxBaseLength].TrimEnd() : Title;
            var copyDetails = new QuizDetails(
                $"{baseTitle}{copySuffix}",
                Description,
                CategoryId,
                Thumbnail,
                TimeMinutes,
                Difficulty,
                PassingScore,
                IsPublic: false,
                Tags.ToList());

            var copiedQuestions = Questions
                .OrderBy(question => question.Index)
                .Select(question => new QuestionDraft(
                    null,
                    question.Text,
                    question.QuestionType,
                    question.Points,
                    question.ImageUrl,
                    question.Explanation,
                    question.Answers
                        .OrderBy(answer => answer.Index)
                        .Select(answer => new AnswerDraft(null, answer.Text, answer.IsCorrect, answer.Explanation))
                        .ToList(),
                    question.TimeLimitSeconds))
                .ToList();

            var copy = new Quiz { AppUserId = newOwnerId, Status = QuizStatus.Draft };
            copy.Update(newSlug, copyDetails);
            copy.ReplaceQuestions(copiedQuestions, strictValidation: false);
            return copy;
        }
    }
}
