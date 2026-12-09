using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.Account;
using QuizMate.Contracts.Answer;
using QuizMate.Contracts.Question;
using QuizMate.Contracts.Quiz;
using QuizMate.Contracts.Result;
using QuizMate.Contracts.ResultAnswer;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Results
{
    /// <summary>Quiz attempts: grading a submission and reading results (owner or admin).</summary>
    internal sealed class ResultService : IResultService
    {
        private readonly IResultRepository _results;
        private readonly IQuizRepository _quizzes;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly QuizCompletedHandler _quizCompletedHandler;
        private readonly TimeProvider _timeProvider;

        private static readonly Expression<Func<Result, ResultDto>> ToDto = r => new ResultDto
        {
            Id = r.Id,
            Quiz = new QuizDto
            {
                Id = r.Quiz.Id,
                Title = r.Quiz.Title,
                Slug = r.Quiz.Slug,
                Description = r.Quiz.Description,
                CreatedAt = r.Quiz.CreatedAt,
                Thumbnail = r.Quiz.Thumbnail,
                TimeMinutes = r.Quiz.TimeMinutes,
                QuestionCount = r.Quiz.Questions.Count,
                Difficulty = r.Quiz.Difficulty ?? "Beginner",
                PassingScore = r.Quiz.PassingScore,
                IsPublic = r.Quiz.IsPublic,
                Rating = r.Quiz.Rating,
                Completions = r.Quiz.Completions,
                CategoryName = r.Quiz.Category != null ? r.Quiz.Category.Name : "Unknown Category",
                AppUser = new UserDto
                {
                    Id = r.Quiz.AppUser.Id,
                    Email = r.Quiz.AppUser.Email,
                    UserName = r.Quiz.AppUser.UserName,
                    DisplayName = r.Quiz.AppUser.DisplayName,
                    AvatarUrl = r.Quiz.AppUser.AvatarUrl,
                    PhoneNumber = r.Quiz.AppUser.PhoneNumber,
                    Role = "",
                    CreatedAt = r.Quiz.AppUser.CreatedAt,
                    Token = "",
                },
                Tags = r.Quiz.Tags,
                Questions = r.Quiz.Questions.Select(question => new QuestionDto
                {
                    Id = question.Id,
                    Text = question.Text,
                    QuestionType = question.QuestionType,
                    Points = question.Points,
                    ImageUrl = question.ImageUrl,
                    Explanation = question.Explanation,
                    Answers = question.Answers.Select(a => new AnswerDto
                    {
                        Id = a.Id,
                        Text = a.Text,
                        IsCorrect = a.IsCorrect,
                        Explanation = a.Explanation ?? string.Empty,
                    }).ToList(),
                }).ToList(),
            },
            AppUserId = r.AppUserId,
            Score = r.Score,
            MaxScore = r.MaxScore,
            CorrectAnswersCount = r.CorrectAnswersCount,
            IncorrectAnswersCount = r.IncorrectAnswersCount,
            UnansweredCount = r.UnansweredCount,
            IsPassed = r.IsPassed,
            PassRate = r.PassRate,
            AttemptedAt = r.AttemptedAt,
            TimeTaken = r.TimeTaken,
            ResultAnswers = r.ResultAnswers.Select(ra => new ResultAnswerDto
            {
                Id = ra.Id,
                ResultId = ra.ResultId,
                QuestionId = ra.QuestionId,
                AnswerId = ra.AnswerId,
                IsCorrect = ra.IsCorrect,
                EarnedPoints = ra.EarnedPoints,
            }).ToList(),
        };

        public ResultService(IResultRepository results
            , IQuizRepository quizzes
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , QuizCompletedHandler quizCompletedHandler
            , TimeProvider timeProvider)
        {
            _results = results;
            _quizzes = quizzes;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _quizCompletedHandler = quizCompletedHandler;
            _timeProvider = timeProvider;
        }

        public Task<List<ResultDto>> ListAllAsync(CancellationToken cancellationToken)
        {
            if (!_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can list every result.");
            }

            return _results.GetQuery()
                .AsNoTracking()
                .AsSplitQuery()
                .Select(ToDto)
                .ToListAsync(cancellationToken);
        }

        public Task<List<ResultDto>> ListMineAsync(CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            return _results.GetQuery()
                .AsNoTracking()
                .AsSplitQuery()
                .Where(r => r.AppUserId == userId)
                .Select(ToDto)
                .ToListAsync(cancellationToken);
        }

        public async Task<ResultDto> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            var callerId = _currentUser.Id;
            var query = _results.GetQuery()
                .AsNoTracking()
                .AsSplitQuery()
                .Where(r => r.Id == id);
            if (!_currentUser.IsAdmin)
            {
                query = query.Where(r => r.AppUserId == callerId);
            }

            var result = await query.Select(ToDto).FirstOrDefaultAsync(cancellationToken);
            if (result != null)
            {
                return result;
            }

            if (!_currentUser.IsAdmin && await _results.AnyAsync(r => r.Id == id, cancellationToken))
            {
                throw new ForbiddenException("You can only read your own results.");
            }
            throw NotFoundException.For(nameof(Result), id);
        }

        /// <summary>Grades the current user's answers on the server and counts the attempt on the quiz.</summary>
        public async Task<ResultDto> SubmitAsync(CreateResultRequestDto request, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var quiz = await _quizzes.GetWithQuestionsAsync(request.QuizId, cancellationToken, QuizAccess.CanRead(_currentUser))
                ?? throw NotFoundException.For(nameof(Quiz), request.QuizId);

            var answers = (request.ResultAnswers ?? []).Select(a => (a.QuestionId, a.AnswerId));
            var (result, completed) = Result.Submit(quiz, userId, request.TimeTaken, answers, _timeProvider.GetUtcNow().UtcDateTime);

            await _unitOfWork.ExecuteTransactionAsync(async ct =>
            {
                _results.Add(result);
                await _unitOfWork.SaveChangesAsync(ct);
                await _quizCompletedHandler.HandleAsync(completed, ct);
            }, cancellationToken: cancellationToken);
            return await GetByIdAsync(result.Id, cancellationToken);
        }
    }
}
