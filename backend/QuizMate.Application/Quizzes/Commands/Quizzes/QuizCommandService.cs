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
using QuizMate.Domain.Helpers;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    internal sealed class QuizCommandService : IQuizCommandService
    {
        private readonly IQuizRepository _quizRepository;
        private readonly ISubjectRepository _subjectRepository;
        private readonly ITopicRepository _topicRepository;
        private readonly IQuizPermissionChecker _quizPermissions;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly IQuizImageCleanupService _imageCleanup;
        private readonly TimeProvider _timeProvider;

        public QuizCommandService(IQuizRepository quizRepository
            , ISubjectRepository subjectRepository
            , ITopicRepository topicRepository
            , IQuizPermissionChecker quizPermissions
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IQuizImageCleanupService imageCleanup
            , TimeProvider timeProvider)
        {
            _quizRepository = quizRepository;
            _subjectRepository = subjectRepository;
            _topicRepository = topicRepository;
            _quizPermissions = quizPermissions;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _imageCleanup = imageCleanup;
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

            var slug = await UniqueSlugAsync(request.Title, null, cancellationToken);
            return await _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                var quiz = Quiz.Create(ownerId, slug, details, questions);
                _quizRepository.Add(quiz);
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

        /// <summary>Saves a complete draft. A published quiz is republished in the same commit.</summary>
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

            quiz.SaveDraft(await SlugForDraftAsync(quiz, request.Title, cancellationToken)
                , details
                , drafts
                , strictValidation: true
                , Now);
            if (quiz.IsPublished())
            {
                quiz.Publish(Now);
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _imageCleanup.DeleteUnusedAsync(previousImageUrls.Except(GetImageUrls(quiz), StringComparer.Ordinal)
                , cancellationToken);
            return quiz.Id;
        }

        /// <summary>Autosaves an incomplete draft. Published copies, sessions and results are untouched.</summary>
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
                    , await UniqueSlugAsync(request.Title, null, cancellationToken)
                    , details
                    , drafts);
                _quizRepository.Add(created);
                await _unitOfWork.SaveChangesAsync(cancellationToken);
                return ToSaveDraftResponse(created);
            }

            var quiz = await GetManagedDraftAsync(quizId.Value, cancellationToken);
            await EnsureSubjectExistsAsync(request.SubjectId, cancellationToken);
            await EnsureTopicsValidAsync(request.SubjectId, request.PrimaryTopicId, drafts, quiz.OwnerId, cancellationToken);

            var previousImageUrls = GetImageUrls(quiz).ToList();
            quiz.SaveDraft(await SlugForDraftAsync(quiz, request.Title, cancellationToken)
                , details
                , drafts
                , strictValidation: false
                , Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _imageCleanup.DeleteUnusedAsync(previousImageUrls.Except(GetImageUrls(quiz), StringComparer.Ordinal)
                , cancellationToken);

            return ToSaveDraftResponse(quiz);
        }

        public async Task<int> ArchiveAsync(int id, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetAsync(candidate => candidate.Id == id, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);
            quiz.Archive();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return quiz.Id;
        }

        /// <summary>Makes the current published copy live again; draft edits still need an explicit publish.</summary>
        public async Task<int> ReactivateAsync(int id, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetAsync(candidate => candidate.Id == id, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);

            quiz.Reactivate();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return quiz.Id;
        }

        public async Task<int> SetVisibilityAsync(int id, bool isPublic, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetAsync(candidate => candidate.Id == id, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);

            quiz.SetVisibility(isPublic);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return quiz.Id;
        }

        /// <summary>Owners copy their draft; everyone else copies what they can take, the current published copy.</summary>
        public async Task<int> DuplicateAsync(int id, CancellationToken cancellationToken)
        {
            var source = await _quizRepository.GetWithQuestionsAsync(id, cancellationToken, _quizPermissions.GetReadFilter())
                ?? throw new NotFoundException("Quiz not found.");
            var content = source.IsOwnedBy(_currentUser.Id) || source.PublishedId is not int publishedId
                ? source
                : await _quizRepository.FindPublishedCopyAsync(source.Id, publishedId, cancellationToken)
                    ?? throw new NotFoundException("Quiz not found.");
            await EnsureSubjectIsActiveAsync(content.SubjectId, cancellationToken);

            var copySlug = await UniqueSlugAsync($"{content.Title} copy", null, cancellationToken);
            var copy = content.Duplicate(_currentUser.Id, copySlug);
            _quizRepository.Add(copy);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return copy.Id;
        }

        /// <summary>Removes images no longer used once the quiz, its published copies and their history are deleted.</summary>
        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            var imageUrls = await _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                var quiz = await _quizRepository.GetAsync(candidate => candidate.Id == id, token)
                    ?? throw new NotFoundException("Quiz not found.");
                _quizPermissions.EnsureCanManage(quiz);

                var urls = await _quizRepository.GetQuery(candidate => candidate.Id == id)
                    .SelectImageUrls()
                    .ToListAsync(token);
                urls.AddRange(await _quizRepository.GetPublishedCopies(id)
                    .SelectImageUrls()
                    .ToListAsync(token));
                await _quizRepository.DeleteAsync(id, token);
                return urls;
            }, cancellationToken: cancellationToken);
            await _imageCleanup.DeleteUnusedAsync(imageUrls, cancellationToken);
        }

        private async Task<Quiz> GetManagedDraftAsync(int quizId, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetWithQuestionsAsync(quizId, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);
            return quiz;
        }

        private async Task EnsureSubjectIsActiveAsync(int subjectId, CancellationToken cancellationToken)
        {
            var subject = await _subjectRepository.FindByIdAsync(subjectId, cancellationToken)
                ?? throw new NotFoundException("Subject not found.");
            if (!subject.IsActive)
            {
                throw new BadRequestException("Selected subject is inactive.");
            }
        }

        private async Task EnsureSubjectExistsAsync(int subjectId, CancellationToken cancellationToken)
        {
            if (await _subjectRepository.FindByIdAsync(subjectId, cancellationToken) == null)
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

            var topics = await _topicRepository.GetListAsync(topic => topicIds.Contains(topic.Id), cancellationToken);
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

        private Task<string> SlugForDraftAsync(Quiz quiz, string title, CancellationToken cancellationToken) =>
            quiz.CanChangeSlug()
                ? UniqueSlugAsync(title, quiz.Id, cancellationToken)
                : Task.FromResult(quiz.Slug);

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

        private async Task<string> UniqueSlugAsync(string title, int? quizId, CancellationToken cancellationToken)
        {
            var baseSlug = SlugHelper.GenerateSlug(title);
            var slug = baseSlug;
            while (await _quizRepository.SlugExistsAsync(slug, quizId, cancellationToken))
            {
                // Suffix after the length limit, so long titles still become unique
                slug = $"{baseSlug}-{Guid.NewGuid().ToString("N")[..4]}";
            }
            return slug;
        }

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
