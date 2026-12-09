using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Question;
using QuizMate.Contracts.Quiz;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Helpers;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Quizzes
{
    /// <summary>Quiz authoring and reading. Changes require the owner or an admin.</summary>
    internal sealed class QuizService : IQuizService
    {
        private readonly IQuizRepository _quizzes;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly IImageStorage _imageStorage;
        private readonly IQuizAiService _quizAi;
        private readonly ILogger<QuizService> _logger;

        public QuizService(IQuizRepository quizzes
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IImageStorage imageStorage
            , IQuizAiService quizAi
            , ILogger<QuizService> logger)
        {
            _quizzes = quizzes;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _imageStorage = imageStorage;
            _quizAi = quizAi;
            _logger = logger;
        }

        public Task<PagingResult<QuizSummaryResponse>> ListAsync(QuizQueryObject query, CancellationToken cancellationToken) =>
            ListPublicAsync(query.ToFilter(), cancellationToken);

        public Task<PagingResult<QuizSummaryResponse>> ListMineAsync(QuizQueryObject query, CancellationToken cancellationToken) =>
            ListPageAsync(_currentUser.Id, query.ToFilter(), cancellationToken);

        public Task<PagingResult<QuizSummaryResponse>> ListByCategoryAsync(string categorySlug, QuizQueryObject query, CancellationToken cancellationToken) =>
            ListPublicAsync(query.ToFilter() with { CategorySlug = categorySlug }, cancellationToken);

        private Task<PagingResult<QuizSummaryResponse>> ListPublicAsync(QuizListFilter filter, CancellationToken cancellationToken) =>
            filter.IsPublic == false
                ? Task.FromResult(new PagingResult<QuizSummaryResponse>([], 0, filter.Page, filter.PageSize))
                : ListPageAsync(null, filter with { IsPublic = true }, cancellationToken);

        private Task<PagingResult<QuizSummaryResponse>> ListPageAsync(int? ownerId, QuizListFilter filter, CancellationToken cancellationToken)
        {
            var query = _quizzes.GetQuery().AsNoTracking();
            if (ownerId != null)
            {
                query = query.Where(q => q.AppUserId == ownerId);
            }
            return query.ListPageAsync(filter, QuizSummaryResponse.GetSelection(), cancellationToken);
        }

        public async Task<TakeQuizResponse> GetByIdAsync(int id, CancellationToken cancellationToken) =>
            await GetReadableQuizQuery()
                    .AsNoTracking()
                    .AsSplitQuery()
                    .Where(q => q.Id == id)
                    .Select(TakeQuizResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw NotFoundException.For(nameof(Quiz), id);

        public async Task<TakeQuizResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken) =>
            await GetReadableQuizQuery()
                    .AsNoTracking()
                    .AsSplitQuery()
                    .Where(q => q.Slug == slug)
                    .Select(TakeQuizResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw NotFoundException.For(nameof(Quiz), slug);

        public async Task<QuizResponse> CreateAsync(CreateQuizRequestDto request, CancellationToken cancellationToken)
        {
            var ownerId = _currentUser.Id;
            var details = new QuizDetails(request.Title, request.Description, request.CategoryId, request.ThumbnailUrl,
                request.TimeMinutes, request.Difficulty, request.PassingScore, request.IsPublic, request.Tags);
            var questions = request.Questions.Select(q => new QuestionDraft(null, q.Text, q.QuestionType, q.Points, q.ImageUrl, q.Explanation,
                q.Answers.Select(a => new AnswerDraft(null, a.Text, a.IsCorrect, a.Explanation)).ToList()));

            var quiz = Quiz.Create(ownerId, await UniqueSlugAsync(request.Title, null, cancellationToken), details, questions);
            _quizzes.Add(quiz);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetWrittenQuizAsync(quiz.Id, cancellationToken);
        }

        public async Task<QuizResponse> UpdateAsync(int id, UpdateQuizRequestDto request, CancellationToken cancellationToken)
        {
            var quiz = await _quizzes.GetWithQuestionsAsync(id, cancellationToken)
                ?? throw NotFoundException.For(nameof(Quiz), id);
            EnsureCanChange(quiz.AppUserId);

            var details = new QuizDetails(request.Title, request.Description, request.CategoryId, request.ThumbnailUrl,
                request.TimeMinutes, request.Difficulty, request.PassingScore, request.IsPublic, request.Tags);
            quiz.Update(await UniqueSlugAsync(request.Title, quiz.Id, cancellationToken), details);
            quiz.ReplaceQuestions(request.Questions.Select(ToDraft).ToList());

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetWrittenQuizAsync(id, cancellationToken);
        }

        /// <summary>Deletes the quiz with its results, saves and sessions, then its thumbnail from image storage.</summary>
        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            var quiz = await _quizzes.GetQuery()
                    .AsNoTracking()
                    .Where(q => q.Id == id)
                    .Select(q => new { q.AppUserId, q.Thumbnail })
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw NotFoundException.For(nameof(Quiz), id);
            EnsureCanChange(quiz.AppUserId);

            await _quizzes.RemoveWithDependentsAsync(id, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            if (!string.IsNullOrEmpty(quiz.Thumbnail))
            {
                var publicId = quiz.Thumbnail.Split('/').Last().Split('.')[0];
                try
                {
                    await _imageStorage.DestroyThumbnailAsync(publicId, cancellationToken);
                }
                catch (Exception ex)
                {
                    // The quiz is already deleted; an orphaned image is not worth failing the request
                    _logger.LogWarning(ex, "Could not delete thumbnail {PublicId} of deleted quiz {QuizId}", publicId, id);
                }
            }
        }

        public async Task<ThumbnailResponse> UploadImageAsync(FileUpload? file, CancellationToken cancellationToken)
        {
            if (file == null || file.Length == 0)
            {
                throw new BadRequestException("No file uploaded");
            }

            try
            {
                return new ThumbnailResponse { ThumbnailUrl = await _imageStorage.UploadQuizThumbnailAsync(file, cancellationToken) };
            }
            catch (ArgumentException ex)
            {
                throw new BadRequestException(ex.Message);
            }
        }

        /// <summary>Deletes a stored quiz image unless another user's quiz or question uses it (admins may delete any).</summary>
        public async Task DestroyImageAsync(string publicId, CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(publicId) || publicId.Contains('/'))
            {
                throw new ForbiddenException("The image id is invalid.");
            }
            if (!_currentUser.IsAdmin && await _quizzes.IsImageUsedByOtherUserAsync(publicId, _currentUser.Id, cancellationToken))
            {
                throw new ForbiddenException("The image is used by another user's quiz.");
            }

            await _imageStorage.DestroyThumbnailAsync(publicId, cancellationToken);
        }

        /// <summary>Asks the AI service for a draft quiz. Nothing is saved.</summary>
        public Task<GeneratedQuizDraftResponse> GenerateAsync(GenerateAiQuizRequestDto request, CancellationToken cancellationToken) =>
            _quizAi.GenerateQuizAsync(request, cancellationToken);

        private async Task<QuizResponse> GetWrittenQuizAsync(int id, CancellationToken cancellationToken) =>
            await _quizzes.GetQuery()
                    .AsNoTracking()
                    .AsSplitQuery()
                    .Where(q => q.Id == id)
                    .Select(QuizResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw NotFoundException.For(nameof(Quiz), id);

        private IQueryable<Quiz> GetReadableQuizQuery()
        {
            int? viewerId = _currentUser.IsAuthenticated ? _currentUser.Id : null;
            var isAdmin = _currentUser.IsAdmin;
            return _quizzes.GetQuery(quiz => quiz.IsPublic || quiz.AppUserId == viewerId || isAdmin);
        }

        private void EnsureCanChange(int ownerId)
        {
            if (ownerId != _currentUser.Id && !_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only the quiz owner or an admin can change this quiz.");
            }
        }

        /// <summary>The slug of <paramref name="title"/>, with a random suffix if another quiz already uses it.</summary>
        private async Task<string> UniqueSlugAsync(string title, int? quizId, CancellationToken cancellationToken)
        {
            var baseSlug = SlugHelper.GenerateSlug(title);
            var slug = baseSlug;
            while (await _quizzes.SlugExistsAsync(slug, quizId, cancellationToken))
            {
                // Suffix after the length limit, so long titles still become unique
                slug = $"{baseSlug}-{Guid.NewGuid().ToString("N")[..4]}";
            }
            return slug;
        }

        private static QuestionDraft ToDraft(UpdateQuestionRequestDto q) => new(q.Id, q.Text, q.QuestionType, q.Points, q.ImageUrl, q.Explanation,
            q.Answers.Select(a => new AnswerDraft(a.Id, a.Text, a.IsCorrect, a.Explanation)).ToList());
    }
}
