using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Account.Queries.Family
{
    internal sealed class FamilyQueryService : IFamilyQueryService
    {
        private readonly IParentStudentLinkRepository parentStudentLinkRepo;
        private readonly ICurrentUser _currentUser;

        public FamilyQueryService(IParentStudentLinkRepository parentStudentLinkRepo
            , ICurrentUser currentUser)
        {
            _parentStudentLinkRepo = parentStudentLinkRepo;
            _currentUser = currentUser;
        }

        public Task<List<LinkedChildResponse>> ListChildrenAsync(CancellationToken cancellationToken) =>
            _parentStudentLinkRepo.GetQuery(link => link.ParentId == _currentUser.Id
                    && link.Status == ParentStudentLinkStatus.Active
                    && link.StudentId != null)
                .AsNoTracking()
                .OrderByDescending(link => link.LinkedAt)
                .ThenBy(link => link.Id)
                .Select(LinkedChildResponse.GetSelection())
                .ToListAsync(cancellationToken);

        public Task<List<LinkedParentResponse>> ListParentsAsync(CancellationToken cancellationToken) =>
            _parentStudentLinkRepo.GetQuery(link => link.StudentId == _currentUser.Id
                    && link.Status == ParentStudentLinkStatus.Active)
                .AsNoTracking()
                .OrderByDescending(link => link.LinkedAt)
                .ThenBy(link => link.Id)
                .Select(LinkedParentResponse.GetSelection())
                .ToListAsync(cancellationToken);
    }
}
