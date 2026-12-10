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
        private readonly IQuizRepository _quizRepository;
        private readonly IQuizPublishTrackingRepository _trackingRepository;
        private readonly IQuizPermissionChecker _quizPermissions;

        public QuizPublishQueryService(IQuizRepository quizRepository
            , IQuizPublishTrackingRepository trackingRepository
            , IQuizPermissionChecker quizPermissions)
        {
            _quizRepository = quizRepository;
            _trackingRepository = trackingRepository;
            _quizPermissions = quizPermissions;
        }

        /// <summary>The fallback for a Studio that missed the realtime publish notice.</summary>
        public async Task<QuizPublishResponse> GetPublishStatusAsync(int quizId, int trackingId, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetAsync(candidate => candidate.Id == quizId, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);

            return await _trackingRepository.GetQuery(tracking => tracking.Id == trackingId && tracking.QuizId == quizId)
                    .AsNoTracking()
                    .Select(QuizPublishResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Publish request not found.");
        }
    }
}
