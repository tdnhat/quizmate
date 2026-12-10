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

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    internal sealed class QuizCommandService : IQuizCommandService
    {
        private readonly IQuizRepository _quizRepository;
        private readonly ICategoryRepository _categoryRepository;
        private readonly IQuizPermissionChecker _quizPermissions;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly IQuizImageCleanupService _imageCleanup;
        private readonly TimeProvider _timeProvider;

        public QuizCommandService(IQuizRepository quizRepository
            , ICategoryRepository categoryRepository
            , IQuizPermissionChecker quizPermissions
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IQuizImageCleanupService imageCleanup
            , TimeProvider timeProvider)
        {
            _quizRepository = quizRepository;
            _categoryRepository = categoryRepository;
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
            return quiz.Id;
        }

        /// <summary>Autosaves an incomplete draft. Published copies, sessions and results are untouched.</summary>
        public async Task<SaveQuizDraftResponse> SaveDraftAsync(int? quizId, SaveQuizDraftRequest request, CancellationToken cancellationToken)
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
                return ToSaveDraftResponse(created);
            }

            var quiz = await GetManagedDraftAsync(quizId.Value, cancellationToken);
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
            await EnsureCategoryIsActiveAsync(content.CategoryId, cancellationToken);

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
