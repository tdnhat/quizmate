using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Quizzes.Entities
{
    /// <summary>
    /// An authoring quiz always holds the editable draft. Publishing clones the draft into a new
    /// <see cref="QuizStatus.PublishedCopy"/> row that sessions and results pin; published copies never change.
    /// </summary>
    public partial class Quiz
    {
        public static Quiz Create(int ownerId
            , string slug
            , QuizDetails details
            , IEnumerable<QuestionDraft> questions)
        {
            var quiz = new Quiz { OwnerId = ownerId, Status = QuizStatus.Draft };
            quiz.Update(slug, details);
            quiz.Questions = CreateQuestions(questions);
            return quiz;
        }

        public bool IsOwnedBy(int userId) => OwnerId == userId;

        public bool IsPublished() => PublishedId != null;

        /// <summary>The slug stays stable once the quiz has been published, so shared links keep working.</summary>
        public bool CanChangeSlug() => PublishedId == null;

        public void Update(string slug, QuizDetails details)
        {
            EnsureValidDetails(details);
            Title = details.Title;
            Slug = slug;
            Description = details.Description;
            EducationStage = details.EducationStage;
            CurriculumId = details.CurriculumId;
            GradeId = details.GradeId;
            SubjectId = details.SubjectId;
            PrimaryTopicId = details.PrimaryTopicId;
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

            if (!Enum.IsDefined(details.EducationStage))
            {
                throw new BadRequestException("A valid education stage is required.");
            }

            if (details.SubjectId <= 0)
            {
                throw new BadRequestException("A valid subject is required.");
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

        /// <summary>Edits only the draft. Live sessions and results keep using their published copy.</summary>
        public void SaveDraft(string slug
            , QuizDetails details
            , IReadOnlyList<QuestionDraft> drafts
            , bool strictValidation
            , DateTime utcNow)
        {
            EnsureAuthoringQuiz();
            Update(slug, details);
            ReplaceQuestions(drafts, strictValidation);
            HasUnpublishedChanges = IsPublished();
            SetUpdatedAt(utcNow);
        }

        public void AppendQuestions(IReadOnlyList<QuestionDraft> newQuestions, DateTime utcNow)
        {
            EnsureAuthoringQuiz();
            var startIndex = Questions.Count == 0 ? 0 : Questions.Max(question => question.Index) + 1;
            for (var offset = 0; offset < newQuestions.Count; offset++)
            {
                Questions.Add(Question.Create(newQuestions[offset], startIndex + offset, strictValidation: false));
            }

            HasUnpublishedChanges = IsPublished();
            SetUpdatedAt(utcNow);
        }

        private void ReplaceQuestions(IReadOnlyList<QuestionDraft> drafts, bool strictValidation)
        {
            var keep = drafts.Where(draft => draft.Id.HasValue).Select(draft => draft.Id!.Value).ToHashSet();
            Questions.RemoveAll(question => !keep.Contains(question.Id));

            // The request order becomes the stored order.
            for (var index = 0; index < drafts.Count; index++)
            {
                var draft = drafts[index];
                var existing = draft.Id.HasValue ? Questions.FirstOrDefault(question => question.Id == draft.Id) : null;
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

        /// <summary>Lists every reason the draft cannot be published. Category availability is checked by the caller.</summary>
        public IReadOnlyList<QuizPublishError> GetPublishErrors()
        {
            var errors = new List<QuizPublishError>();
            if (string.IsNullOrWhiteSpace(Title))
            {
                errors.Add(new QuizPublishError(null, "title", "A quiz must have a title."));
            }

            var questions = Questions.OrderBy(question => question.Index).ToList();
            if (questions.Count == 0)
            {
                errors.Add(new QuizPublishError(null, "questions", "A quiz must have at least one question before publishing."));
            }

            for (var index = 0; index < questions.Count; index++)
            {
                errors.AddRange(questions[index].GetPublishErrors(index));
            }
            return errors;
        }

        /// <summary>
        /// Clones the draft into a new published copy and points this quiz at it. The first publish makes the
        /// quiz live; later publishes keep an archived quiz archived.
        /// </summary>
        public Quiz Publish(DateTime utcNow)
        {
            EnsureAuthoringQuiz();
            var errors = GetPublishErrors();
            if (errors.Count > 0)
            {
                throw new QuizPublishValidationException(errors);
            }

            var copy = ClonePublishedCopy(utcNow);
            PublishedCopy = copy;
            PublishedOn = utcNow;
            HasUnpublishedChanges = false;
            if (Status == QuizStatus.Draft)
            {
                Status = QuizStatus.Published;
            }
            return copy;
        }

        // Every cloned row keeps Id = 0, so EF inserts a new quiz, questions and answers.
        private Quiz ClonePublishedCopy(DateTime utcNow)
        {
            var copy = new Quiz
            {
                OwnerId = OwnerId,
                OriginalQuiz = this,
                Status = QuizStatus.PublishedCopy,
                PublishedOn = utcNow,
            };
            copy.Update(Slug, GetDetails() with { Tags = Tags.ToList() });
            copy.Questions = CreateQuestions(Questions.OrderBy(question => question.Index)
                .Select(question => question.ToDraft()));
            return copy;
        }

        private QuizDetails GetDetails() =>
            new(Title
                , Description
                , EducationStage
                , CurriculumId
                , GradeId
                , SubjectId
                , PrimaryTopicId
                , Thumbnail
                , TimeMinutes
                , Difficulty
                , PassingScore
                , IsPublic
                , Tags);

        public void Archive()
        {
            EnsureAuthoringQuiz();
            Status = QuizStatus.Archived;
        }

        /// <summary>Restores the current published copy. Unpublished draft edits stay in the draft.</summary>
        public void Reactivate()
        {
            EnsureAuthoringQuiz();
            if (!IsPublished())
            {
                throw new ConflictException("Publish the quiz before reactivating it.");
            }

            Status = QuizStatus.Published;
        }

        /// <summary>Visibility controls availability, so it applies at once rather than at the next publish.</summary>
        public void SetVisibility(bool isPublic)
        {
            EnsureAuthoringQuiz();
            IsPublic = isPublic;
        }

        /// <summary>Starts a new private draft from this quiz's content: a draft or a published copy.</summary>
        public Quiz Duplicate(int newOwnerId, string newSlug)
        {
            const string copySuffix = " (Copy)";
            var maxBaseLength = TitleMaxLength - copySuffix.Length;
            var baseTitle = Title.Length > maxBaseLength ? Title[..maxBaseLength].TrimEnd() : Title;
            return Create(newOwnerId
                , newSlug
                , GetDetails() with
                {
                    Title = $"{baseTitle}{copySuffix}",
                    IsPublic = false,
                    Tags = Tags.ToList(),
                }
                , Questions.OrderBy(question => question.Index).Select(question => question.ToDraft()));
        }

        private void EnsureAuthoringQuiz()
        {
            if (Status == QuizStatus.PublishedCopy)
            {
                throw new ConflictException("A published quiz copy cannot be changed.");
            }
        }

        private static List<Question> CreateQuestions(IEnumerable<QuestionDraft> questions) =>
            questions.Select((question, index) => Question.Create(question, index, strictValidation: false)).ToList();
    }
}
