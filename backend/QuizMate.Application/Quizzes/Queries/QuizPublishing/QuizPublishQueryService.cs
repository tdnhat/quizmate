using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Queries.QuizPublishing
{
    internal interface IQuizPublishQueryService : IFeatureService
    {
        Task<QuizPublishResponse> GetPublishStatusAsync(int quizId, int trackingId, CancellationToken cancellationToken);
    }

    internal sealed class QuizPublishQueryService : IQuizPublishQueryService
    {
        private readonly IQuizRepository _quizRepo;
        private readonly IQuizPublishTrackingRepository _quizPublishTrackingRepo;
        private readonly IQuizPermissionChecker _quizPermissionChecker;

        public QuizPublishQueryService(IQuizRepository quizRepo
            , IQuizPublishTrackingRepository quizPublishTrackingRepo
            , IQuizPermissionChecker quizPermissionChecker)
        {
            _quizRepo = quizRepo;
            _quizPublishTrackingRepo = quizPublishTrackingRepo;
            _quizPermissionChecker = quizPermissionChecker;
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
    }
}
