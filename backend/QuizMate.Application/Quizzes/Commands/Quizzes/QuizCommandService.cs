using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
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
        private readonly ILogger<QuizCommandService> _logger;

        public QuizCommandService(IQuizRepository quizRepository
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IImageStorage imageStorage
            , ILogger<QuizCommandService> logger)
        {
            _quizRepository = quizRepository;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _imageStorage = imageStorage;
            _logger = logger;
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
            var quiz = await _quizRepository.GetQuery(candidate => candidate.Id == id)
                    .AsNoTracking()
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw NotFoundException.For(nameof(Quiz), id);
            EnsureCanChange(quiz);

            await _quizRepository.RemoveWithDependentsAsync(id, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            if (!string.IsNullOrEmpty(quiz.Thumbnail))
            {
                var publicId = _imageStorage.GetPublicId(quiz.Thumbnail);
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
