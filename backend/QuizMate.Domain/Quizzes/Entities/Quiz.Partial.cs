using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Quiz
    {
        public static Quiz Create(int ownerId
            , QuizDetails details
            , IEnumerable<QuestionDraft> questions)
        {
            var quiz = new Quiz { OwnerId = ownerId, Status = QuizStatus.Draft };
            quiz.Update(details);
            quiz.Questions = CreateQuestions(questions);
            return quiz;
        }

        public bool IsOwnedBy(int userId) => OwnerId == userId;

        public bool IsPublished() => PublishedId != null;

        /// <summary>False when the published copy already matches the draft, so publishing again would only clone it.</summary>
        public bool HasContentToPublish() => !IsPublished() || HasUnpublishedChanges;

        public void Update(QuizDetails details)
        {
            EnsureValidDetails(details);
            Title = details.Title;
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
            ExamSettings = details.ExamSettings;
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

            details.ExamSettings?.Validate();
            if (details.PassingScore is < MinPassingScore or > MaxPassingScore)
            {
                throw new BadRequestException($"A passing score must be between {MinPassingScore} and {MaxPassingScore}.");
            }

            if (details.TimeMinutes < 0)
            {
                throw new BadRequestException("A time limit cannot be negative.");
            }
        }

        public void SaveDraft(QuizDetails details
            , IReadOnlyList<QuestionDraft> drafts
            , bool strictValidation
            , DateTime utcNow)
        {
            EnsureAuthoringQuiz();
            Update(details);
            ReplaceQuestions(drafts, strictValidation);
            HasUnpublishedChanges = IsPublished();
            SetUpdatedAt(utcNow);
        }

        public (bool Details, bool Questions) ComparePublication(Quiz publication)
        {
            // The published copy has different database IDs. Compare the ordered content instead.
            var details = (GetDetails() with { Tags = publication.Tags, IsPublic = publication.IsPublic }) != publication.GetDetails()
                || !Tags.SequenceEqual(publication.Tags);
            var questions = Questions.Count != publication.Questions.Count ||
                Questions.OrderBy(q => q.Index).Zip(publication.Questions.OrderBy(q => q.Index))
                    .Any(pair =>
                    {
                        var draft = pair.First.ToNewQuestionDraft();
                        var published = pair.Second.ToNewQuestionDraft();
                        return (draft with { Answers = published.Answers }) != published
                            || !draft.Answers.SequenceEqual(published.Answers);
                    });
            return (details, questions);
        }

        public void DiscardUnpublishedChanges(Quiz publication, DateTime utcNow)
        {
            EnsureAuthoringQuiz();
            if (PublishedId != publication.Id || publication.OriginalQuizId != Id
                || publication.Status != QuizStatus.PublishedCopy)
            {
                throw new ConflictException("The published quiz has changed.");
            }

            // Visibility is managed independently and takes effect immediately.
            var details = publication.GetDetails() with { IsPublic = IsPublic, Tags = publication.Tags.ToList() };
            var questions = publication.Questions.OrderBy(q => q.Index).Select(q => q.ToNewQuestionDraft()).ToList();
            SaveDraft(details, questions, strictValidation: false, utcNow);
            HasUnpublishedChanges = false;
        }

        public void RefreshPublicationState(Quiz publication)
        {
            var changes = ComparePublication(publication);
            HasUnpublishedChanges = changes.Details || changes.Questions;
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
            copy.Update(GetDetails() with { Tags = Tags.ToList() });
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
                , Tags
                , ExamSettings);

        public void Archive()
        {
            EnsureAuthoringQuiz();
            Status = QuizStatus.Archived;
        }

        public void Reactivate()
        {
            EnsureAuthoringQuiz();
            if (!IsPublished())
            {
                throw new ConflictException("Publish the quiz before reactivating it.");
            }

            Status = QuizStatus.Published;
        }

        public void SetVisibility(bool isPublic)
        {
            EnsureAuthoringQuiz();
            IsPublic = isPublic;
        }

        public Quiz Duplicate(int newOwnerId)
        {
            const string copySuffix = " (Copy)";
            var maxBaseLength = TitleMaxLength - copySuffix.Length;
            var baseTitle = Title.Length > maxBaseLength ? Title[..maxBaseLength].TrimEnd() : Title;
            return Create(newOwnerId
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
