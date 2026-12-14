using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Common;
using QuizMate.Application.Quizzes.Commands.QuizImages;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    internal sealed class QuizCommandService : IQuizCommandService
    {
        private readonly IQuizRepository _quizRepo;
        private readonly ISubjectRepository _subjectRepo;
        private readonly ITopicRepository _topicRepo;
        private readonly IQuizPermissionChecker _quizPermissionChecker;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly IQuizImageCleaner _quizImageCleaner;
        private readonly TimeProvider _timeProvider;

        public QuizCommandService(IQuizRepository quizRepo
            , ISubjectRepository subjectRepo
            , ITopicRepository topicRepo
            , IQuizPermissionChecker quizPermissionChecker
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IQuizImageCleaner quizImageCleaner
            , TimeProvider timeProvider)
        {
            _quizRepo = quizRepo;
            _subjectRepo = subjectRepo;
            _topicRepo = topicRepo;
            _quizPermissionChecker = quizPermissionChecker;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _quizImageCleaner = quizImageCleaner;
            _timeProvider = timeProvider;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public async Task<int> CreateAsync(CreateQuizRequest request, CancellationToken cancellationToken)
        {
            var ownerId = _currentUser.Id;
            await EnsureSubjectIsActiveAsync(request.SubjectId, cancellationToken);

            var details = new QuizDetails(request.Title
                , request.Description
                , request.EducationStage
                , request.CurriculumId
                , request.GradeId
                , request.SubjectId
                , request.PrimaryTopicId
                , request.ThumbnailUrl
                , request.TimeMinutes
                , ParseDifficulty(request.Difficulty)
                , request.PassingScore
                , request.IsPublic
                , request.Tags);
            var questions = request.Questions.Select(ToDraft).ToList();
            await EnsureTopicsValidAsync(request.SubjectId, request.PrimaryTopicId, questions, ownerId, cancellationToken);

            return await _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                var quiz = Quiz.Create(ownerId, details, questions);
                _quizRepo.Add(quiz);
                // The quiz row must exist before its copy can point back at it.
                await _unitOfWork.SaveChangesAsync(token);
                if (request.PublishImmediately)
                {
                    quiz.Publish(Now);
                    await _unitOfWork.SaveChangesAsync(token);
                }
                return quiz.Id;
            }, cancellationToken: cancellationToken);
        }

        public async Task<int> UpdateAsync(int id, UpdateQuizRequest request, CancellationToken cancellationToken)
        {
            var quiz = await GetManagedDraftAsync(id, cancellationToken);
            await EnsureSubjectIsActiveAsync(request.SubjectId, cancellationToken);

            var previousImageUrls = GetImageUrls(quiz).ToList();
            var details = new QuizDetails(request.Title
                , request.Description
                , request.EducationStage
                , request.CurriculumId
                , request.GradeId
                , request.SubjectId
                , request.PrimaryTopicId
                , request.ThumbnailUrl
                , request.TimeMinutes
                , ParseDifficulty(request.Difficulty)
                , request.PassingScore
                , request.IsPublic
                , request.Tags);
            var drafts = request.Questions.Select(ToDraft).ToList();
            await EnsureTopicsValidAsync(request.SubjectId, request.PrimaryTopicId, drafts, quiz.OwnerId, cancellationToken);

            quiz.SaveDraft(details
                , drafts
                , strictValidation: true
                , Now);
            if (quiz.IsPublished())
            {
                quiz.Publish(Now);
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _quizImageCleaner.DeleteUnusedAsync(previousImageUrls.Except(GetImageUrls(quiz), StringComparer.Ordinal)
                , cancellationToken);
            return quiz.Id;
        }

        public async Task<SaveQuizDraftResponse> SaveDraftAsync(int? quizId, SaveQuizDraftRequest request, CancellationToken cancellationToken)
        {
            var details = new QuizDetails(request.Title
                , request.Description
                , request.EducationStage
                , request.CurriculumId
                , request.GradeId
                , request.SubjectId
                , request.PrimaryTopicId
                , request.ThumbnailUrl
                , request.TimeMinutes
                , ParseDifficulty(request.Difficulty)
                , request.PassingScore
                , request.IsPublic
                , request.Tags);
            var drafts = request.Questions.Select(ToDraft).ToList();

            if (!quizId.HasValue)
            {
                await EnsureSubjectExistsAsync(request.SubjectId, cancellationToken);
                await EnsureTopicsValidAsync(request.SubjectId, request.PrimaryTopicId, drafts, _currentUser.Id, cancellationToken);
                var created = Quiz.Create(_currentUser.Id
                    , details
                    , drafts);
                _quizRepo.Add(created);
                await _unitOfWork.SaveChangesAsync(cancellationToken);
                return ToSaveDraftResponse(created);
            }

            var quiz = await GetManagedDraftAsync(quizId.Value, cancellationToken);
            EnsureCurrentVersion(quiz, request.ExpectedDraftVersion);
            await EnsureSubjectExistsAsync(request.SubjectId, cancellationToken);
            await EnsureTopicsValidAsync(request.SubjectId, request.PrimaryTopicId, drafts, quiz.OwnerId, cancellationToken);

            var previousImageUrls = GetImageUrls(quiz).ToList();
            quiz.SaveDraft(details
                , drafts
                , strictValidation: false
                , Now);
            if (quiz.PublishedId is int publishedId)
            {
                var publication = await _quizRepo.FindPublishedCopyAsync(quiz.Id, publishedId, cancellationToken);
                if (publication != null) quiz.RefreshPublicationState(publication);
            }
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _quizImageCleaner.DeleteUnusedAsync(previousImageUrls.Except(GetImageUrls(quiz), StringComparer.Ordinal)
                , cancellationToken);

            return ToSaveDraftResponse(quiz);
        }

        private static void EnsureCurrentVersion(Quiz quiz, uint? expectedDraftVersion)
        {
            if (expectedDraftVersion.HasValue && expectedDraftVersion.Value != quiz.Version)
            {
                throw new ConflictException("This draft changed elsewhere. Reload to continue.");
            }
        }

        public async Task<int> DiscardDraftAsync(int id, uint expectedDraftVersion, CancellationToken cancellationToken)
        {
            var quiz = await GetManagedDraftAsync(id, cancellationToken);
            EnsureCurrentVersion(quiz, expectedDraftVersion);
            if (quiz.PublishedId is not int publishedId)
            {
                throw new ConflictException("This quiz has no published version.");
            }
            if (!quiz.HasUnpublishedChanges) return id;

            var publication = await _quizRepo.FindPublishedCopyAsync(id, publishedId, cancellationToken)
                ?? throw new NotFoundException("Published quiz not found.");
            var previousImageUrls = GetImageUrls(quiz).ToList();
            quiz.DiscardUnpublishedChanges(publication, Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _quizImageCleaner.DeleteUnusedAsync(previousImageUrls.Except(GetImageUrls(quiz), StringComparer.Ordinal)
                , cancellationToken);
            return quiz.Id;
        }

        public async Task<int> ArchiveAsync(int id, uint? expectedDraftVersion, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepo.GetAsync(candidate => candidate.Id == id, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissionChecker.EnsureCanManage(quiz);
            EnsureCurrentVersion(quiz, expectedDraftVersion);
            quiz.Archive();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return quiz.Id;
        }

        public async Task<int> ReactivateAsync(int id, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepo.GetAsync(candidate => candidate.Id == id, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissionChecker.EnsureCanManage(quiz);

            quiz.Reactivate();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return quiz.Id;
        }

        public async Task<int> SetVisibilityAsync(int id, bool isPublic, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepo.GetAsync(candidate => candidate.Id == id, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissionChecker.EnsureCanManage(quiz);

            quiz.SetVisibility(isPublic);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return quiz.Id;
        }

        public async Task<int> DuplicateAsync(int id, CancellationToken cancellationToken)
        {
            var source = await _quizRepo.GetWithQuestionsAsync(id, cancellationToken, _quizPermissionChecker.GetReadFilter())
                ?? throw new NotFoundException("Quiz not found.");
            var content = source.IsOwnedBy(_currentUser.Id) || source.PublishedId is not int publishedId
                ? source
                : await _quizRepo.FindPublishedCopyAsync(source.Id, publishedId, cancellationToken)
                    ?? throw new NotFoundException("Quiz not found.");
            await EnsureSubjectIsActiveAsync(content.SubjectId, cancellationToken);

            var copy = content.Duplicate(_currentUser.Id);
            _quizRepo.Add(copy);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return copy.Id;
        }

        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            var imageUrls = await _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                var quiz = await _quizRepo.GetAsync(candidate => candidate.Id == id, token)
                    ?? throw new NotFoundException("Quiz not found.");
                _quizPermissionChecker.EnsureCanManage(quiz);

                var urls = await _quizRepo.GetQuery(candidate => candidate.Id == id)
                    .SelectImageUrls()
                    .ToListAsync(token);
                urls.AddRange(await _quizRepo.GetPublishedCopies(id)
                    .SelectImageUrls()
                    .ToListAsync(token));
                await _quizRepo.DeleteAsync(id, token);
                return urls;
            }, cancellationToken: cancellationToken);
            await _quizImageCleaner.DeleteUnusedAsync(imageUrls, cancellationToken);
        }

        private async Task<Quiz> GetManagedDraftAsync(int quizId, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepo.GetWithQuestionsAsync(quizId, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissionChecker.EnsureCanManage(quiz);
            return quiz;
        }

        private async Task EnsureSubjectIsActiveAsync(int subjectId, CancellationToken cancellationToken)
        {
            var subject = await _subjectRepo.FindByIdAsync(subjectId, cancellationToken)
                ?? throw new NotFoundException("Subject not found.");
            if (!subject.IsActive)
            {
                throw new BadRequestException("Selected subject is inactive.");
            }
        }

        private async Task EnsureSubjectExistsAsync(int subjectId, CancellationToken cancellationToken)
        {
            if (await _subjectRepo.FindByIdAsync(subjectId, cancellationToken) == null)
            {
                throw new NotFoundException("Subject not found.");
            }
        }

        private async Task EnsureTopicsValidAsync(int subjectId
            , int? primaryTopicId
            , IReadOnlyList<QuestionDraft> questions
            , int ownerId
            , CancellationToken cancellationToken)
        {
            var topicIds = questions
                .Where(question => question.TopicId.HasValue)
                .Select(question => question.TopicId!.Value)
                .Concat(primaryTopicId.HasValue ? [primaryTopicId.Value] : [])
                .Distinct()
                .ToList();

            if (topicIds.Count == 0)
            {
                return;
            }

            var topics = await _topicRepo.GetListAsync(topic => topicIds.Contains(topic.Id), cancellationToken);
            if (topics.Count != topicIds.Count)
            {
                throw new NotFoundException("One or more referenced topics were not found.");
            }

            foreach (var topic in topics)
            {
                if (topic.SubjectId != subjectId)
                {
                    throw new BadRequestException($"Topic '{topic.Name}' does not belong to the selected subject.");
                }

                if (!topic.IsOfficial && !_currentUser.IsAdmin && topic.OwnerId != ownerId)
                {
                    throw new ForbiddenException($"You cannot use custom topic '{topic.Name}'.");
                }
            }
        }

        private static IEnumerable<string> GetImageUrls(Quiz quiz) =>
            quiz.Questions.Select(question => question.ImageUrl)
                .Append(quiz.Thumbnail)
                .OfType<string>();

        private static SaveQuizDraftResponse ToSaveDraftResponse(Quiz quiz) => new()
        {
            Id = quiz.Id,
            DraftVersion = quiz.Version,
            Status = quiz.Status.ToString(),
            PublishedId = quiz.PublishedId,
            HasUnpublishedChanges = quiz.HasUnpublishedChanges,
            Questions = quiz.Questions.OrderBy(question => question.Index)
                .Select(question => new SaveQuizDraftResponse.DraftQuestionResponse
                {
                    Id = question.Id,
                    AnswerIds = question.Answers.OrderBy(answer => answer.Index).Select(answer => answer.Id).ToList(),
                }).ToList(),
        };

        private static QuizDifficulty ParseDifficulty(string difficulty) =>
            EnumValues.Parse<QuizDifficulty>(difficulty, "A quiz difficulty");

        private static QuestionType ParseQuestionType(string questionType) =>
            EnumValues.Parse<QuestionType>(questionType, "A question type");

        private static CognitiveLevel ParseCognitiveLevel(string cognitiveLevel) =>
            string.IsNullOrWhiteSpace(cognitiveLevel)
                ? CognitiveLevel.Understand
                : EnumValues.Parse<CognitiveLevel>(cognitiveLevel, "A cognitive level");

        private static ContentFormat ParseContentFormat(string contentFormat) =>
            string.IsNullOrWhiteSpace(contentFormat)
                ? ContentFormat.MarkdownLatex
                : EnumValues.Parse<ContentFormat>(contentFormat, "A content format");

        private static QuestionDraft ToDraft(CreateQuestionRequest question) => new(
            null,
            question.Text,
            ParseQuestionType(question.QuestionType),
            question.Points,
            question.ImageUrl,
            question.Explanation,
            question.Answers.Select(answer => new AnswerDraft(null, answer.Text, answer.IsCorrect, answer.Explanation, answer.MatchText, answer.OrderIndex)).ToList(),
            question.TimeLimitSeconds,
            question.TopicId,
            ParseCognitiveLevel(question.CognitiveLevel),
            ParseContentFormat(question.ContentFormat),
            question.AudioUrl,
            question.GradingConfig);

        private static QuestionDraft ToDraft(UpdateQuestionRequest question) => new(
            question.Id,
            question.Text,
            ParseQuestionType(question.QuestionType),
            question.Points,
            question.ImageUrl,
            question.Explanation,
            question.Answers.Select(answer => new AnswerDraft(answer.Id, answer.Text, answer.IsCorrect, answer.Explanation, answer.MatchText, answer.OrderIndex)).ToList(),
            question.TimeLimitSeconds,
            question.TopicId,
            ParseCognitiveLevel(question.CognitiveLevel),
            ParseContentFormat(question.ContentFormat),
            question.AudioUrl,
            question.GradingConfig);

        private static QuestionDraft ToDraft(SaveQuizDraftRequest.DraftQuestionRequest question) => new(
            question.Id,
            question.Text ?? string.Empty,
            ParseQuestionType(question.QuestionType),
            question.Points,
            question.ImageUrl,
            question.Explanation,
            question.Answers.Select(answer => new AnswerDraft(answer.Id, answer.Text ?? string.Empty, answer.IsCorrect, answer.Explanation, answer.MatchText, answer.OrderIndex)).ToList(),
            question.TimeLimitSeconds,
            question.TopicId,
            ParseCognitiveLevel(question.CognitiveLevel),
            ParseContentFormat(question.ContentFormat),
            question.AudioUrl,
            question.GradingConfig);
    }
}
