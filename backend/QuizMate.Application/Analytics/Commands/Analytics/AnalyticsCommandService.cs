using QuizMate.Application.Abstractions;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Analytics.Commands.Analytics
{
    internal sealed class AnalyticsCommandService : IAnalyticsCommandService
    {
        private readonly IParentStudentLinkRepository _parentStudentLinkRepo;
        private readonly IParentWeeklyDigestRepository _parentWeeklyDigestRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;

        public AnalyticsCommandService(IParentStudentLinkRepository parentStudentLinkRepo
            , IParentWeeklyDigestRepository parentWeeklyDigestRepo
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser)
        {
            _parentStudentLinkRepo = parentStudentLinkRepo;
            _parentWeeklyDigestRepo = parentWeeklyDigestRepo;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
        }

        public async Task MarkWeeklyDigestAsReadAsync(int digestId, CancellationToken cancellationToken)
        {
            if (!_currentUser.IsAuthenticated)
            {
                throw new UnauthorizedException("Authentication is required.");
            }

            var digest = await _parentWeeklyDigestRepo.FindByIdAsync(digestId, cancellationToken);
            if (digest == null || digest.ParentId != _currentUser.Id
                || !await _parentStudentLinkRepo.HasActiveLinkAsync(_currentUser.Id, digest.StudentId, cancellationToken))
            {
                throw new NotFoundException("Weekly digest not found.");
            }

            digest.MarkAsRead();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }
}
