using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Question;
using QuizMate.Contracts.Quiz;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Helpers;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Quizzes
{
    /// <summary>Quiz authoring and reading. Changes require the owner or an admin.</summary>
    internal sealed class QuizService(
        IUnitOfWork unitOfWork,
        ICurrentUser currentUser,
        ICloudinaryService imageStorage,
        IQuizAiService quizAi,
        ILogger<QuizService> logger)
    {
        private IQuizRepository Quizzes => unitOfWork.QuizRepository;

        public Task<PagingResult<QuizSummaryDto>> ListAsync(QuizQueryObject query, CancellationToken cancellationToken) =>
            ListPublicAsync(query.ToFilter(), cancellationToken);

        public Task<PagingResult<QuizSummaryDto>> ListMineAsync(QuizQueryObject query, CancellationToken cancellationToken) =>
            ListPageAsync(currentUser.Id, query.ToFilter(), cancellationToken);

        public Task<PagingResult<QuizSummaryDto>> ListByCategoryAsync(string categorySlug, QuizQueryObject query, CancellationToken cancellationToken) =>
            ListPublicAsync(query.ToFilter() with { CategorySlug = categorySlug }, cancellationToken);

        private Task<PagingResult<QuizSummaryDto>> ListPublicAsync(QuizListFilter filter, CancellationToken cancellationToken) =>
            filter.IsPublic == false
                ? Task.FromResult(new PagingResult<QuizSummaryDto>([], 0, filter.Page, filter.PageSize))
                : ListPageAsync(null, filter with { IsPublic = true }, cancellationToken);

        private async Task<PagingResult<QuizSummaryDto>> ListPageAsync(int? ownerId, QuizListFilter filter, CancellationToken cancellationToken)
        {
            var (items, totalCount) = await Quizzes.ListAsync(ownerId, filter, QuizProjections.ToSummary, cancellationToken);
            return new PagingResult<QuizSummaryDto>(items, totalCount, filter.Page, filter.PageSize);
        }

        public async Task<TakeQuizResponse> GetByIdAsync(int id, CancellationToken cancellationToken) =>
            await Quizzes.FindByIdAsync(id, QuizProjections.ToTakeQuiz, cancellationToken, QuizAccess.CanRead(currentUser))
                ?? throw NotFoundException.For(nameof(Quiz), id);

        public async Task<TakeQuizResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken) =>
            await Quizzes.FindBySlugAsync(slug, QuizProjections.ToTakeQuiz, cancellationToken, QuizAccess.CanRead(currentUser))
                ?? throw NotFoundException.For(nameof(Quiz), slug);

        public async Task<QuizDto> CreateAsync(CreateQuizRequestDto request, CancellationToken cancellationToken)
        {
            var ownerId = currentUser.Id;
            var details = new QuizDetails(request.Title, request.Description, request.CategoryId, request.ThumbnailUrl,
                request.TimeMinutes, request.Difficulty, request.PassingScore, request.IsPublic, request.Tags);
            var questions = request.Questions.Select(q => new QuestionDraft(null, q.Text, q.QuestionType, q.Points, q.ImageUrl, q.Explanation,
                q.Answers.Select(a => new AnswerDraft(null, a.Text, a.IsCorrect, a.Explanation)).ToList()));

            var quiz = Quiz.Create(ownerId, await UniqueSlugAsync(request.Title, null, cancellationToken), details, questions);
            Quizzes.Add(quiz);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetWrittenQuizAsync(quiz.Id, cancellationToken);
        }

        public async Task<QuizDto> UpdateAsync(int id, UpdateQuizRequestDto request, CancellationToken cancellationToken)
        {
            var quiz = await Quizzes.GetWithQuestionsAsync(id, cancellationToken)
                ?? throw NotFoundException.For(nameof(Quiz), id);
            EnsureCanChange(quiz.AppUserId);

            var details = new QuizDetails(request.Title, request.Description, request.CategoryId, request.ThumbnailUrl,
                request.TimeMinutes, request.Difficulty, request.PassingScore, request.IsPublic, request.Tags);
            quiz.Update(await UniqueSlugAsync(request.Title, quiz.Id, cancellationToken), details);
            quiz.ReplaceQuestions(request.Questions.Select(ToDraft).ToList());

            await unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetWrittenQuizAsync(id, cancellationToken);
        }

        /// <summary>Deletes the quiz with its results, saves and sessions, then its thumbnail from image storage.</summary>
        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            var quiz = await Quizzes.FindByIdAsync(id, q => new { q.AppUserId, q.Thumbnail }, cancellationToken)
                ?? throw NotFoundException.For(nameof(Quiz), id);
            EnsureCanChange(quiz.AppUserId);

            await Quizzes.RemoveWithDependentsAsync(id, cancellationToken);
            await unitOfWork.SaveChangesAsync(cancellationToken);

            if (!string.IsNullOrEmpty(quiz.Thumbnail))
            {
                var publicId = quiz.Thumbnail.Split('/').Last().Split('.')[0];
                try
                {
                    await imageStorage.DestroyThumbnailAsync(publicId);
                }
                catch (Exception ex)
                {
                    // The quiz is already deleted; an orphaned image is not worth failing the request
                    logger.LogWarning(ex, "Could not delete thumbnail {PublicId} of deleted quiz {QuizId}", publicId, id);
                }
            }
        }

        public async Task<ThumbnailResponseDto> UploadImageAsync(IFormFile? file)
        {
            if (file == null || file.Length == 0)
            {
                throw new BadRequestException("No file uploaded");
            }

            try
            {
                return new ThumbnailResponseDto { ThumbnailUrl = await imageStorage.UploadQuizThumbnailAsync(file) };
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
            if (!currentUser.IsAdmin && await Quizzes.IsImageUsedByOtherUserAsync(publicId, currentUser.Id, cancellationToken))
            {
                throw new ForbiddenException("The image is used by another user's quiz.");
            }

            await imageStorage.DestroyThumbnailAsync(publicId);
        }

        /// <summary>Asks the AI service for a draft quiz. Nothing is saved.</summary>
        public async Task<GeneratedQuizDraftResponse> GenerateAsync(GenerateAiQuizRequestDto request)
        {
            var draft = await quizAi.GenerateQuizAsync(request);
            return new GeneratedQuizDraftResponse(
                draft.Title, draft.Description, draft.CategoryId, draft.Difficulty,
                draft.TimeMinutes, draft.PassingScore, draft.IsPublic, draft.Tags,
                draft.Questions.Select(question => new GeneratedQuizQuestionResponse(
                    question.Text, question.QuestionType, question.Points, question.ImageUrl, question.Explanation,
                    question.Answers.Select(answer => new GeneratedQuizAnswerResponse(
                        answer.Text, answer.IsCorrect, answer.Explanation)).ToList())).ToList());
        }

        private async Task<QuizDto> GetWrittenQuizAsync(int id, CancellationToken cancellationToken) =>
            await Quizzes.FindByIdAsync(id, QuizProjections.ToDto, cancellationToken)
                ?? throw NotFoundException.For(nameof(Quiz), id);

        private void EnsureCanChange(int ownerId)
        {
            if (ownerId != currentUser.Id && !currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only the quiz owner or an admin can change this quiz.");
            }
        }

        /// <summary>The slug of <paramref name="title"/>, with a random suffix if another quiz already uses it.</summary>
        private async Task<string> UniqueSlugAsync(string title, int? quizId, CancellationToken cancellationToken)
        {
            var baseSlug = SlugHelper.GenerateSlug(title);
            var slug = baseSlug;
            while (await Quizzes.SlugExistsAsync(slug, quizId, cancellationToken))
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
