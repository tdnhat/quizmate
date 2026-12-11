using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Quizzes.Publishing;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Queries.QuizPublishing
{
    internal interface IQuizPublishQueryService : IFeatureService
    {
        Task<QuizPublishResponse> GetPublishStatusAsync(int quizId, int trackingId, CancellationToken cancellationToken);

        Task<QuizPublishValidationResponse> ValidatePublishAsync(int quizId, CancellationToken cancellationToken);
    }

    internal sealed class QuizPublishQueryService : IQuizPublishQueryService
    {
        private readonly IQuizRepository _quizRepo;
        private readonly IQuizPublishTrackingRepository _quizPublishTrackingRepo;
        private readonly IQuizPermissionChecker _quizPermissionChecker;
        private readonly IQuizPublishValidator _quizPublishValidator;

        public QuizPublishQueryService(IQuizRepository quizRepo
            , IQuizPublishTrackingRepository quizPublishTrackingRepo
            , IQuizPermissionChecker quizPermissionChecker
            , IQuizPublishValidator quizPublishValidator)
        {
            _quizRepo = quizRepo;
            _quizPublishTrackingRepo = quizPublishTrackingRepo;
            _quizPermissionChecker = quizPermissionChecker;
            _quizPublishValidator = quizPublishValidator;
        }

        public async Task<QuizPublishResponse> GetPublishStatusAsync(int quizId, int trackingId, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepo.GetAsync(candidate => candidate.Id == quizId, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissionChecker.EnsureCanManage(quiz);

            return await _quizPublishTrackingRepo.GetByIdForQuizQuery(trackingId, quizId)
                    .AsNoTracking()
                    .Select(QuizPublishResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Publish request not found.");
        }

        public async Task<QuizPublishValidationResponse> ValidatePublishAsync(int quizId, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepo.FindDraftWithQuestionsAsync(quizId, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissionChecker.EnsureCanManage(quiz);
            if (quiz.Status == QuizStatus.PublishedCopy)
            {
                throw new ConflictException("A published quiz copy cannot be published.");
            }

            var errors = await _quizPublishValidator.ValidateAsync(quiz, cancellationToken);
            return new QuizPublishValidationResponse
            {
                IsValid = errors.Count == 0,
                HasBrokenReferences = errors.Any(error => error.IsBroken),
                Errors = errors.Select(error => new QuizPublishErrorResponse
                {
                    QuestionIndex = error.QuestionIndex,
                    QuestionId = error.QuestionId,
                    Field = error.Field,
                    Message = error.Message,
                    IsBroken = error.IsBroken,
                }).ToList(),
            };
        }
    }
}
