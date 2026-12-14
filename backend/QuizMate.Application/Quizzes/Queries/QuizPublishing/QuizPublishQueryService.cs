using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Quizzes.Publishing;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Assignments.Repositories;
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
        private readonly IAssignmentRepository _assignmentRepo;
        private readonly IQuizRepository _quizRepo;
        private readonly IQuizPublishTrackingRepository _quizPublishTrackingRepo;
        private readonly IQuizPermissionChecker _quizPermissionChecker;
        private readonly IQuizPublishValidator _quizPublishValidator;

        public QuizPublishQueryService(IQuizRepository quizRepo
            , IQuizPublishTrackingRepository quizPublishTrackingRepo
            , IQuizPermissionChecker quizPermissionChecker
            , IQuizPublishValidator quizPublishValidator
            , IAssignmentRepository assignmentRepo)
        {
            _assignmentRepo = assignmentRepo;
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
            var response = new QuizPublishValidationResponse
            {
                DraftVersion = quiz.Version,
                QuestionCount = quiz.Questions.Count,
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
            if (!response.IsValid) return response;

            if (quiz.PublishedId is int publishedId)
            {
                var publication = await _quizRepo.FindPublishedCopyAsync(quizId, publishedId, cancellationToken)
                    ?? throw new NotFoundException("Published quiz not found.");
                (response.DetailsChanged, response.QuestionsChanged) = quiz.ComparePublication(publication);
                var usage = await _assignmentRepo.GetQuery(a => a.QuizId == quizId
                        && a.Status == AssignmentStatus.Published && !a.Classroom.IsArchived)
                    .GroupBy(a => a.QuizId)
                    .Select(group => new
                    {
                        Assignments = group.Count(),
                        Classrooms = group.Select(a => a.ClassroomId).Distinct().Count()
                    })
                    .SingleOrDefaultAsync(cancellationToken);
                response.AssignmentCount = usage?.Assignments ?? 0;
                response.ClassroomCount = usage?.Classrooms ?? 0;
            }
            return response;
        }
    }
}
