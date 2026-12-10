using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Account.Queries.Family
{
    internal sealed class FamilyQueryService : IFamilyQueryService
    {
        private readonly IParentStudentLinkRepository _linkRepository;
        private readonly ICurrentUser _currentUser;

        public FamilyQueryService(IParentStudentLinkRepository linkRepository
            , ICurrentUser currentUser)
        {
            _linkRepository = linkRepository;
            _currentUser = currentUser;
        }

        public Task<List<LinkedChildResponse>> ListChildrenAsync(CancellationToken cancellationToken) =>
            _linkRepository.GetQuery(link => link.ParentId == _currentUser.Id
                    && link.Status == ParentStudentLinkStatus.Active
                    && link.StudentId != null)
                .AsNoTracking()
                .OrderByDescending(link => link.LinkedAt)
                .ThenBy(link => link.Id)
                .Select(LinkedChildResponse.GetSelection())
                .ToListAsync(cancellationToken);

        public Task<List<LinkedParentResponse>> ListParentsAsync(CancellationToken cancellationToken) =>
            _linkRepository.GetQuery(link => link.StudentId == _currentUser.Id
                    && link.Status == ParentStudentLinkStatus.Active)
                .AsNoTracking()
                .OrderByDescending(link => link.LinkedAt)
                .ThenBy(link => link.Id)
                .Select(LinkedParentResponse.GetSelection())
                .ToListAsync(cancellationToken);
    }
}
