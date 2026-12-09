using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Quizzes.Commands.QuizImages;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Helpers;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.QuizSessions.Repositories;
using QuizMate.Application.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    /// <summary>Quiz authoring. Changes require the owner or an admin.</summary>
    internal sealed class QuizCommandService : IQuizCommandService
    {
        private readonly IQuizRepository _quizRepository;
        private readonly IQuizSessionRepository _quizSessionRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly IQuizImageCleanupService _imageCleanup;

        public QuizCommandService(IQuizRepository quizRepository
            , IQuizSessionRepository quizSessionRepository
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IQuizImageCleanupService imageCleanup)
        {
            _quizRepository = quizRepository;
            _quizSessionRepository = quizSessionRepository;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _imageCleanup = imageCleanup;
        }

        public async Task<QuizResponse> CreateAsync(CreateQuizRequest request, CancellationToken cancellationToken)
        {
            var ownerId = _currentUser.Id;
            var details = new QuizDetails(request.Title, request.Description, request.CategoryId, request.ThumbnailUrl,
                request.TimeMinutes, ParseDifficulty(request.Difficulty), request.PassingScore, request.IsPublic, request.Tags);
            var questions = request.Questions.Select(q => new QuestionDraft(null, q.Text, ParseQuestionType(q.QuestionType), q.Points, q.ImageUrl, q.Explanation,
                q.Answers.Select(a => new AnswerDraft(null, a.Text, a.IsCorrect, a.Explanation)).ToList()));

            var quiz = Quiz.Create(ownerId, await UniqueSlugAsync(request.Title, null, cancellationToken), details, questions);
            _quizRepository.Add(quiz);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetWrittenQuizAsync(quiz.Id, cancellationToken);
        }

        public async Task<QuizResponse> UpdateAsync(int id, UpdateQuizRequest request, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetWithQuestionsAsync(id, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            EnsureCanChange(quiz);
            await EnsureNoOpenSessionAsync(id, cancellationToken);

            var previousImageUrls = GetImageUrls(quiz).ToList();
            var details = new QuizDetails(request.Title, request.Description, request.CategoryId, request.ThumbnailUrl,
                request.TimeMinutes, ParseDifficulty(request.Difficulty), request.PassingScore, request.IsPublic, request.Tags);
            quiz.Update(await UniqueSlugAsync(request.Title, quiz.Id, cancellationToken), details);
            quiz.ReplaceQuestions(request.Questions.Select(ToDraft).ToList());

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _imageCleanup.DeleteUnusedAsync(
                previousImageUrls.Except(GetImageUrls(quiz), StringComparer.Ordinal), cancellationToken);

            return await GetWrittenQuizAsync(id, cancellationToken);
        }

        /// <summary>Removes retired quiz images after the database cascade commits.</summary>
        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetQuery(candidate => candidate.Id == id)
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            EnsureCanChange(quiz);

            var imageUrls = await _quizRepository.GetQuery(candidate => candidate.Id == id)
                .SelectImageUrls()
                .ToListAsync(cancellationToken);

            _quizRepository.Remove(quiz);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _imageCleanup.DeleteUnusedAsync(imageUrls, cancellationToken);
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
                ?? throw new NotFoundException("Quiz not found.");

        private void EnsureCanChange(Quiz quiz)
        {
            if (!quiz.IsOwnedBy(_currentUser.Id) && !_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only the quiz owner or an admin can change this quiz.");
            }
        }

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

        private static QuestionDraft ToDraft(UpdateQuestionRequest q) => new(q.Id, q.Text, ParseQuestionType(q.QuestionType), q.Points, q.ImageUrl, q.Explanation,
            q.Answers.Select(a => new AnswerDraft(a.Id, a.Text, a.IsCorrect, a.Explanation)).ToList());
    }
}
