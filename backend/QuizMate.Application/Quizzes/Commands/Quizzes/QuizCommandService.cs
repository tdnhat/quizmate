using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Interfaces;
using QuizMate.Application.Quizzes.Jobs;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Helpers;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    /// <summary>Quiz authoring. Changes require the owner or an admin.</summary>
    internal sealed class QuizCommandService : IQuizCommandService
    {
        private readonly IQuizRepository _quizRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly IImageStorage _imageStorage;
        private readonly OnDeleteQuizThumbnailJob _onDeleteQuizThumbnailJob;
        private readonly ILogger<QuizCommandService> _logger;
        private readonly IBackgroundJobManager? _backgroundJobManager;

        public QuizCommandService(IQuizRepository quizRepository
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IImageStorage imageStorage
            , OnDeleteQuizThumbnailJob onDeleteQuizThumbnailJob
            , ILogger<QuizCommandService> logger
            , IBackgroundJobManager? backgroundJobManager = null)
        {
            _quizRepository = quizRepository;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _imageStorage = imageStorage;
            _onDeleteQuizThumbnailJob = onDeleteQuizThumbnailJob;
            _logger = logger;
            _backgroundJobManager = backgroundJobManager;
        }

        public async Task<QuizResponse> CreateAsync(CreateQuizRequest request, CancellationToken cancellationToken)
        {
            var ownerId = _currentUser.Id;
            var details = new QuizDetails(request.Title, request.Description, request.CategoryId, request.ThumbnailUrl,
                request.TimeMinutes, request.Difficulty, request.PassingScore, request.IsPublic, request.Tags);
            var questions = request.Questions.Select(q => new QuestionDraft(null, q.Text, q.QuestionType, q.Points, q.ImageUrl, q.Explanation,
                q.Answers.Select(a => new AnswerDraft(null, a.Text, a.IsCorrect, a.Explanation)).ToList()));

            var quiz = Quiz.Create(ownerId, await UniqueSlugAsync(request.Title, null, cancellationToken), details, questions);
            _quizRepository.Add(quiz);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetWrittenQuizAsync(quiz.Id, cancellationToken);
        }

        public async Task<QuizResponse> UpdateAsync(int id, UpdateQuizRequest request, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetWithQuestionsAsync(id, cancellationToken)
                ?? throw NotFoundException.For(nameof(Quiz), id);
            EnsureCanChange(quiz);

            var previousImageUrls = GetImageUrls(quiz).ToList();
            var details = new QuizDetails(request.Title, request.Description, request.CategoryId, request.ThumbnailUrl,
                request.TimeMinutes, request.Difficulty, request.PassingScore, request.IsPublic, request.Tags);
            quiz.Update(await UniqueSlugAsync(request.Title, quiz.Id, cancellationToken), details);
            quiz.ReplaceQuestions(request.Questions.Select(ToDraft).ToList());

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            foreach (var imageUrl in previousImageUrls.Except(GetImageUrls(quiz), StringComparer.Ordinal))
            {
                await CleanUpQuizImageAsync(id, imageUrl, cancellationToken);
            }

            return await GetWrittenQuizAsync(id, cancellationToken);
        }

        /// <summary>Deletes the quiz and its dependents, then requests cleanup of its thumbnail.</summary>
        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetQuery(candidate => candidate.Id == id)
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw NotFoundException.For(nameof(Quiz), id);
            EnsureCanChange(quiz);

            // The database cascades the delete to everything that references the quiz (QuizConfiguration)
            _quizRepository.Remove(quiz);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await CleanUpQuizImageAsync(id, quiz.Thumbnail, cancellationToken);
        }

        private async Task CleanUpQuizImageAsync(int quizId, string? imageUrl, CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(imageUrl))
            {
                return;
            }

            try
            {
                var publicId = _imageStorage.GetPublicId(imageUrl);
                if (_backgroundJobManager != null)
                {
                    _backgroundJobManager.Enqueue<OnDeleteQuizThumbnailJob>(_ => _.ExecuteAsync(publicId, CancellationToken.None));
                }
                else
                {
                    await _onDeleteQuizThumbnailJob.ExecuteAsync(publicId, cancellationToken);
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Could not start image cleanup for quiz {QuizId}", quizId);
            }
        }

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
                ?? throw NotFoundException.For(nameof(Quiz), id);

        private void EnsureCanChange(Quiz quiz)
        {
            if (!quiz.IsOwnedBy(_currentUser.Id) && !_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only the quiz owner or an admin can change this quiz.");
            }
        }

        /// <summary>The slug of <paramref name="title"/>, with a random suffix if another quiz already uses it.</summary>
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

        private static QuestionDraft ToDraft(UpdateQuestionRequest q) => new(q.Id, q.Text, q.QuestionType, q.Points, q.ImageUrl, q.Explanation,
            q.Answers.Select(a => new AnswerDraft(a.Id, a.Text, a.IsCorrect, a.Explanation)).ToList());
    }
}
