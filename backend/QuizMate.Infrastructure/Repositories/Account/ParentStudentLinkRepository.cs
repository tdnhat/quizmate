using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Account
{
    public sealed class ParentStudentLinkRepository
        : Repository<ParentStudentLink>, IParentStudentLinkRepository
    {
        public ParentStudentLinkRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<ParentStudentLink?> FindByIdAsync(int id, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(link => link.Id == id, cancellationToken);

        public Task<ParentStudentLink?> FindPendingByInviteCodeAsync(string inviteCode, CancellationToken cancellationToken)
        {
            var normalized = inviteCode.Trim().ToUpperInvariant();
            return DbSet.FirstOrDefaultAsync(link => link.InviteCode == normalized
                && link.Status == ParentStudentLinkStatus.Pending
                && link.LinkType == ParentStudentLinkType.Invited, cancellationToken);
        }

        public Task<bool> HasActiveLinkAsync(int parentId, int studentId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(link => link.ParentId == parentId
                && link.StudentId == studentId
                && link.Status == ParentStudentLinkStatus.Active, cancellationToken);

        public Task<ParentStudentLink?> FindActiveManagedChildLinkAsync(int parentId, int studentId, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(link => link.ParentId == parentId
                && link.StudentId == studentId
                && link.LinkType == ParentStudentLinkType.ManagedChild
                && link.Status == ParentStudentLinkStatus.Active, cancellationToken);
    }
}
