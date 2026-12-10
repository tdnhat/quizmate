using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Common;
using QuizMate.Application.Quizzes.Commands.QuizImages;
using QuizMate.Application.Quizzes.Jobs;
using QuizMate.Application.Quizzes.Policies;
using QuizMate.Application.Quizzes.Publishing;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Categories.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Helpers;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    /// <summary>
    /// Authoring edits the draft on the quiz row. Publishing validates the draft, records a tracked request, then
    /// clones the draft into a published copy during the request or, for large drafts, in <see cref="PublishQuizJob"/>.
    /// </summary>
    internal sealed class QuizCommandService : IQuizCommandService
    {
        private readonly IQuizRepository _quizRepository;
        private readonly ICategoryRepository _categoryRepository;
        private readonly IQuizPublishTrackingRepository _trackingRepository;
        private readonly IQuizPermissionChecker _quizPermissions;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly IQuizImageCleanupService _imageCleanup;
        private readonly IQuizPublisher _publisher;
        private readonly TimeProvider _timeProvider;
        private readonly IBackgroundJobManager? _jobs;

        public QuizCommandService(IQuizRepository quizRepository
            , ICategoryRepository categoryRepository
            , IQuizPublishTrackingRepository trackingRepository
            , IQuizPermissionChecker quizPermissions
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IQuizImageCleanupService imageCleanup
            , IQuizPublisher publisher
            , TimeProvider timeProvider
            , IBackgroundJobManager? jobs = null)
        {
            _quizRepository = quizRepository;
            _categoryRepository = categoryRepository;
            _trackingRepository = trackingRepository;
            _quizPermissions = quizPermissions;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _imageCleanup = imageCleanup;
            _publisher = publisher;
            _timeProvider = timeProvider;
            _jobs = jobs;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public async Task<QuizResponse> CreateAsync(CreateQuizRequest request, CancellationToken cancellationToken)
        {
            var ownerId = _currentUser.Id;
            await EnsureCategoryIsActiveAsync(request.CategoryId, cancellationToken);

            var details = new QuizDetails(request.Title, request.Description, request.CategoryId, request.ThumbnailUrl,
                request.TimeMinutes, ParseDifficulty(request.Difficulty), request.PassingScore, request.IsPublic, request.Tags);
            var questions = request.Questions.Select(q => new QuestionDraft(
                null,
                q.Text,
                ParseQuestionType(q.QuestionType),
                q.Points,
                q.ImageUrl,
                q.Explanation,
                q.Answers.Select(a => new AnswerDraft(null, a.Text, a.IsCorrect, a.Explanation)).ToList(),
                q.TimeLimitSeconds)).ToList();

            var slug = await UniqueSlugAsync(request.Title, null, cancellationToken);
            var quizId = await _unitOfWork.ExecuteTransactionAsync(async token =>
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
            return await GetWrittenQuizAsync(quizId, cancellationToken);
        }

        /// <summary>Saves a complete draft. A published quiz is republished in the same commit.</summary>
        public async Task<QuizResponse> UpdateAsync(int id, UpdateQuizRequest request, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetWithQuestionsAsync(id, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);
            await EnsureCategoryIsActiveAsync(request.CategoryId, cancellationToken);

            var previousImageUrls = GetImageUrls(quiz).ToList();
            var details = new QuizDetails(request.Title, request.Description, request.CategoryId, request.ThumbnailUrl,
                request.TimeMinutes, ParseDifficulty(request.Difficulty), request.PassingScore, request.IsPublic, request.Tags);
            quiz.SaveDraft(await SlugForDraftAsync(quiz, request.Title, cancellationToken)
                , details
                , request.Questions.Select(ToDraft).ToList()
                , strictValidation: true
                , Now);
            if (quiz.IsPublished())
            {
                quiz.Publish(Now);
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _imageCleanup.DeleteUnusedAsync(previousImageUrls.Except(GetImageUrls(quiz), StringComparer.Ordinal)
                , cancellationToken);
            return await GetWrittenQuizAsync(id, cancellationToken);
        }

        /// <summary>Autosaves an incomplete draft. Published copies, sessions and results are untouched.</summary>
        public async Task<QuizResponse> SaveDraftAsync(int? quizId, SaveQuizDraftRequest request, CancellationToken cancellationToken)
        {
            var details = new QuizDetails(request.Title, request.Description, request.CategoryId, request.ThumbnailUrl,
                request.TimeMinutes, ParseDifficulty(request.Difficulty), request.PassingScore, request.IsPublic, request.Tags);
            var drafts = request.Questions.Select(ToDraft).ToList();

            if (!quizId.HasValue)
            {
                await EnsureCategoryExistsAsync(request.CategoryId, cancellationToken);
                var created = Quiz.Create(_currentUser.Id
                    , await UniqueSlugAsync(request.Title, null, cancellationToken)
                    , details
                    , drafts);
                _quizRepository.Add(created);
                await _unitOfWork.SaveChangesAsync(cancellationToken);
                var createdResponse = await GetWrittenQuizAsync(created.Id, cancellationToken);
                createdResponse.DraftVersion = created.Version;
                return createdResponse;
            }

            var quiz = await _quizRepository.GetWithQuestionsAsync(quizId.Value, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);
            await EnsureCategoryExistsAsync(request.CategoryId, cancellationToken);

            var previousImageUrls = GetImageUrls(quiz).ToList();
            quiz.SaveDraft(await SlugForDraftAsync(quiz, request.Title, cancellationToken)
                , details
                , drafts
                , strictValidation: false
                , Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _imageCleanup.DeleteUnusedAsync(previousImageUrls.Except(GetImageUrls(quiz), StringComparer.Ordinal)
                , cancellationToken);

            var response = await GetWrittenQuizAsync(quiz.Id, cancellationToken);
            response.DraftVersion = quiz.Version;
            return response;
        }

        /// <summary>
        /// Validates the draft, then records a publish request. Small drafts are cloned now (Succeeded); larger ones
        /// go to <see cref="PublishQuizJob"/> (InProgress). Either way the requesting connection gets a realtime notice.
        /// </summary>
        public async Task<QuizPublishResponse> PublishAsync(int id, uint? expectedDraftVersion, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetWithQuestionsAsync(id, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);
            if (expectedDraftVersion.HasValue && quiz.Version != expectedDraftVersion.Value)
            {
                throw new ConflictException(QuizPublishDefaults.StaleDraftMessage);
            }

            var errors = quiz.GetPublishErrors().ToList();
            var category = await _categoryRepository.FindByIdAsync(quiz.CategoryId, cancellationToken);
            if (category is not { IsActive: true })
            {
                errors.Insert(0, new QuizPublishError(null, "categoryId", "Selected category is inactive."));
            }
            if (errors.Count > 0)
            {
                throw new QuizPublishValidationException(errors);
            }

            var runInline = _jobs == null || quiz.Questions.Count <= QuizPublishDefaults.InlineQuestionLimit;
            var expectedVersion = quiz.Version;
            var requestedById = _currentUser.Id;
            var connectionId = _currentUser.WsConnectionId;
            var trackingId = await _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                // ux_quiz_publish_trackings_quiz_id_in_progress turns a second concurrent publish into 409 Conflict.
                var tracking = QuizPublishTracking.Start(id, requestedById, expectedVersion, connectionId);
                _trackingRepository.Add(tracking);
                await _unitOfWork.SaveChangesAsync(token);

                if (!runInline)
                {
                    // The job starts only if this transaction commits.
                    tracking.AttachJob(_jobs!.Enqueue<PublishQuizJob>(job =>
                        job.ExecuteAsync(tracking.Id, CancellationToken.None)));
                    await _unitOfWork.SaveChangesAsync(token);
                }
                return tracking.Id;
            }, cancellationToken: cancellationToken);

            if (!runInline)
            {
                return await _trackingRepository.GetQuery(tracking => tracking.Id == trackingId)
                    .AsNoTracking()
                    .Select(QuizPublishResponse.GetSelection())
                    .FirstAsync(cancellationToken);
            }

            var outcome = await _publisher.RunAsync(trackingId, throwOnFailure: true, cancellationToken);
            outcome.Quiz = await GetWrittenQuizAsync(id, cancellationToken);
            return outcome;
        }

        public async Task<QuizResponse> ArchiveAsync(int id, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetAsync(candidate => candidate.Id == id, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);
            quiz.Archive();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetWrittenQuizAsync(id, cancellationToken);
        }

        /// <summary>Makes the current published copy live again; draft edits still need an explicit publish.</summary>
        public async Task<QuizResponse> ReactivateAsync(int id, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetAsync(candidate => candidate.Id == id, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);

            quiz.Reactivate();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetWrittenQuizAsync(id, cancellationToken);
        }

        public async Task<QuizResponse> SetVisibilityAsync(int id, bool isPublic, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetAsync(candidate => candidate.Id == id, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);

            quiz.SetVisibility(isPublic);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetWrittenQuizAsync(id, cancellationToken);
        }

        /// <summary>Owners copy their draft; everyone else copies what they can take, the current published copy.</summary>
        public async Task<QuizResponse> DuplicateAsync(int id, CancellationToken cancellationToken)
        {
            var source = await _quizRepository.GetWithQuestionsAsync(id, cancellationToken, _quizPermissions.GetReadFilter())
                ?? throw new NotFoundException("Quiz not found.");
            var content = source.IsOwnedBy(_currentUser.Id) || source.PublishedId is not int publishedId
                ? source
                : await _quizRepository.FindPublishedCopyAsync(source.Id, publishedId, cancellationToken)
                    ?? throw new NotFoundException("Quiz not found.");
            await EnsureCategoryIsActiveAsync(content.CategoryId, cancellationToken);

            var copySlug = await UniqueSlugAsync($"{content.Title} copy", null, cancellationToken);
            var copy = content.Duplicate(_currentUser.Id, copySlug);
            _quizRepository.Add(copy);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetWrittenQuizAsync(copy.Id, cancellationToken);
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

        private async Task EnsureCategoryIsActiveAsync(int categoryId, CancellationToken cancellationToken)
        {
            var category = await _categoryRepository.FindByIdAsync(categoryId, cancellationToken)
                ?? throw new NotFoundException("Category not found.");
            if (!category.IsActive)
            {
                throw new BadRequestException("Selected category is inactive.");
            }
        }

        // Drafts may keep an inactive category; publishing rejects it.
        private async Task EnsureCategoryExistsAsync(int categoryId, CancellationToken cancellationToken)
        {
            if (await _categoryRepository.FindByIdAsync(categoryId, cancellationToken) == null)
            {
                throw new NotFoundException("Category not found.");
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

        private async Task<QuizResponse> GetWrittenQuizAsync(int id, CancellationToken cancellationToken) =>
            await _quizRepository.GetQuery(quiz => quiz.Id == id)
                    .AsNoTracking()
                    .AsSplitQuery()
                    .Select(QuizResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");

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

        private static QuestionDraft ToDraft(UpdateQuestionRequest q) => new(
            q.Id,
            q.Text,
            ParseQuestionType(q.QuestionType),
            q.Points,
            q.ImageUrl,
            q.Explanation,
            q.Answers.Select(a => new AnswerDraft(a.Id, a.Text, a.IsCorrect, a.Explanation)).ToList(),
            q.TimeLimitSeconds);

        private static QuestionDraft ToDraft(SaveQuizDraftRequest.DraftQuestionRequest q) => new(
            q.Id,
            q.Text ?? string.Empty,
            ParseQuestionType(q.QuestionType),
            q.Points,
            q.ImageUrl,
            q.Explanation,
            q.Answers.Select(a => new AnswerDraft(a.Id, a.Text ?? string.Empty, a.IsCorrect, a.Explanation)).ToList(),
            q.TimeLimitSeconds);
    }
}
