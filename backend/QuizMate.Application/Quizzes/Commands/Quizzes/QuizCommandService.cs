using System.Data;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Common;
using QuizMate.Application.Quizzes.Commands.QuizImages;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Categories.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Helpers;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.QuizSessions.Repositories;

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    /// <summary>Quiz authoring and lifecycle management. Changes require the owner or an admin.</summary>
    internal sealed class QuizCommandService : IQuizCommandService
    {
        private readonly IQuizRepository _quizRepository;
        private readonly ICategoryRepository _categoryRepository;
        private readonly IQuizSessionRepository _quizSessionRepository;
        private readonly IQuizPermissionChecker _quizPermissions;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly IQuizImageCleanupService _imageCleanup;
        private readonly TimeProvider _timeProvider;

        public QuizCommandService(IQuizRepository quizRepository
            , ICategoryRepository categoryRepository
            , IQuizSessionRepository quizSessionRepository
            , IQuizPermissionChecker quizPermissions
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IQuizImageCleanupService imageCleanup
            , TimeProvider timeProvider)
        {
            _quizRepository = quizRepository;
            _categoryRepository = categoryRepository;
            _quizSessionRepository = quizSessionRepository;
            _quizPermissions = quizPermissions;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _imageCleanup = imageCleanup;
            _timeProvider = timeProvider;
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
                q.TimeLimitSeconds));

            var quiz = Quiz.Create(ownerId
                , await UniqueSlugAsync(request.Title, null, cancellationToken)
                , details
                , questions
                , Now
                , request.PublishImmediately);
            _quizRepository.Add(quiz);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetWrittenQuizAsync(quiz.Id, cancellationToken);
        }

        public async Task<QuizResponse> UpdateAsync(int id, UpdateQuizRequest request, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetWithQuestionsAsync(id, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);
            await EnsureCategoryIsActiveAsync(request.CategoryId, cancellationToken);
            await EnsureNoOpenSessionAsync(id, cancellationToken);

            var previousImageUrls = GetImageUrls(quiz).ToList();
            var details = new QuizDetails(request.Title, request.Description, request.CategoryId, request.ThumbnailUrl,
                request.TimeMinutes, ParseDifficulty(request.Difficulty), request.PassingScore, request.IsPublic, request.Tags);
            quiz.Update(await UniqueSlugAsync(request.Title, quiz.Id, cancellationToken), details);
            quiz.ReplaceQuestions(request.Questions.Select(ToDraft).ToList(), strictValidation: quiz.Status == QuizStatus.Published);
            quiz.ClearPendingDraft();
            quiz.SetUpdatedAt(Now);

            if (quiz.Status == QuizStatus.Published)
            {
                quiz.Publish(Now);
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _imageCleanup.DeleteUnusedAsync(
                previousImageUrls.Except(GetImageUrls(quiz), StringComparer.Ordinal), cancellationToken);

            return await GetWrittenQuizAsync(id, cancellationToken);
        }

        public async Task<QuizResponse> SaveDraftAsync(int? quizId, SaveQuizDraftRequest request, CancellationToken cancellationToken)
        {
            var details = new QuizDetails(request.Title, request.Description, request.CategoryId, request.ThumbnailUrl,
                request.TimeMinutes, ParseDifficulty(request.Difficulty), request.PassingScore, request.IsPublic, request.Tags);
            var drafts = request.Questions.Select(ToDraft).ToList();

            if (!quizId.HasValue)
            {
                await EnsureCategoryIsActiveAsync(request.CategoryId, cancellationToken);
                var created = Quiz.Create(_currentUser.Id
                    , await UniqueSlugAsync(request.Title, null, cancellationToken)
                    , details
                    , drafts
                    , Now
                    , publishImmediately: false);
                _quizRepository.Add(created);
                await _unitOfWork.SaveChangesAsync(cancellationToken);
                var createdResponse = await GetWrittenQuizAsync(created.Id, cancellationToken);
                createdResponse.DraftVersion = created.Version;
                return createdResponse;
            }

            var quiz = await _quizRepository.GetWithQuestionsAsync(quizId.Value, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);
            var categoryName = await EnsureCategoryIsActiveAsync(request.CategoryId, cancellationToken);

            var previousImageUrls = GetImageUrls(quiz).ToList();
            var slug = quiz.Status == QuizStatus.Draft
                ? await UniqueSlugAsync(request.Title, quiz.Id, cancellationToken)
                : quiz.Slug;
            quiz.SaveDraft(slug, details, drafts, Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _imageCleanup.DeleteUnusedAsync(
                previousImageUrls.Except(GetImageUrls(quiz), StringComparer.Ordinal), cancellationToken);

            var response = await GetWrittenQuizAsync(quiz.Id, cancellationToken);
            response.ApplyDraft(quiz.PendingDraft, quiz.DraftCategoryId, categoryName);
            response.DraftVersion = quiz.Version;
            return response;
        }

        public async Task<QuizResponse> PublishAsync(int id, uint? expectedDraftVersion, CancellationToken cancellationToken)
        {
            // Session creation also uses Serializable so it can never start against content being replaced.
            var retiredImages = await _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                var quiz = await _quizRepository.GetWithQuestionsAsync(id, token)
                    ?? throw new NotFoundException("Quiz not found.");
                _quizPermissions.EnsureCanManage(quiz);
                if (expectedDraftVersion.HasValue && quiz.Version != expectedDraftVersion.Value)
                {
                    throw new ConflictException("The quiz changed after this draft was saved. Reload it before publishing.");
                }
                await EnsureCategoryIsActiveAsync(quiz.DraftCategoryId ?? quiz.CategoryId, token);

                var previousImageUrls = GetImageUrls(quiz).ToList();
                if (quiz.PendingDraft is { } draft)
                {
                    await EnsureNoOpenSessionAsync(id, token);
                    var slug = quiz.PublishedAt.HasValue
                        ? quiz.Slug
                        : await UniqueSlugAsync(draft.Title, quiz.Id, token);
                    quiz.ApplyDraft(slug);
                }

                quiz.Publish(Now);
                await _unitOfWork.SaveChangesAsync(token);
                return previousImageUrls.Except(GetImageUrls(quiz), StringComparer.Ordinal).ToList();
            }, IsolationLevel.Serializable, cancellationToken: cancellationToken);
            await _imageCleanup.DeleteUnusedAsync(retiredImages, cancellationToken);
            return await GetWrittenQuizAsync(id, cancellationToken);
        }

        public async Task<QuizResponse> ArchiveAsync(int id, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetQuery(candidate => candidate.Id == id)
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);
            await EnsureNoOpenSessionAsync(id, cancellationToken);

            quiz.Archive();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetWrittenQuizAsync(id, cancellationToken);
        }

        public async Task<QuizResponse> SetVisibilityAsync(int id, bool isPublic, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetQuery(candidate => candidate.Id == id)
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);

            quiz.SetVisibility(isPublic);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetWrittenQuizAsync(id, cancellationToken);
        }

        public async Task<QuizResponse> DuplicateAsync(int id, CancellationToken cancellationToken)
        {
            var source = await _quizRepository.GetWithQuestionsAsync(id, cancellationToken, _quizPermissions.GetReadFilter())
                ?? throw new NotFoundException("Quiz not found.");
            await EnsureCategoryIsActiveAsync(source.CategoryId, cancellationToken);

            var copySlug = await UniqueSlugAsync($"{source.Title} copy", null, cancellationToken);
            var copy = source.Duplicate(_currentUser.Id, copySlug);
            _quizRepository.Add(copy);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetWrittenQuizAsync(copy.Id, cancellationToken);
        }

        /// <summary>Removes retired quiz images after the database cascade commits.</summary>
        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetQuery(candidate => candidate.Id == id)
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);

            var imageUrls = await _quizRepository.GetQuery(candidate => candidate.Id == id)
                .SelectImageUrls()
                .ToListAsync(cancellationToken);

            _quizRepository.Remove(quiz);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _imageCleanup.DeleteUnusedAsync(imageUrls.Concat(quiz.DraftImageUrls), cancellationToken);
        }

        private async Task<string> EnsureCategoryIsActiveAsync(int categoryId, CancellationToken cancellationToken)
        {
            var category = await _categoryRepository.FindByIdAsync(categoryId, cancellationToken)
                ?? throw new NotFoundException("Category not found.");
            if (!category.IsActive)
            {
                throw new BadRequestException("Selected category is inactive.");
            }

            return category.Name;
        }

        private static IEnumerable<string> GetImageUrls(Quiz quiz) =>
            quiz.Questions.Select(question => question.ImageUrl)
                .Append(quiz.Thumbnail)
                .OfType<string>()
                .Concat(quiz.DraftImageUrls);

        private async Task<QuizResponse> GetWrittenQuizAsync(int id, CancellationToken cancellationToken) =>
            await _quizRepository.GetQuery(quiz => quiz.Id == id)
                    .AsNoTracking()
                    .AsSplitQuery()
                    .Select(QuizResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");

        // A live session addresses questions by their place in the quiz, so edits would move it to another question.
        private async Task EnsureNoOpenSessionAsync(int quizId, CancellationToken cancellationToken)
        {
            if (await _quizSessionRepository.AnyAsync(session => session.QuizId == quizId
                    && (session.Status == QuizSessionStatus.Waiting || session.Status == QuizSessionStatus.Active),
                    cancellationToken))
            {
                throw new ConflictException("A quiz cannot be changed while a live session is using it.");
            }
        }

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
