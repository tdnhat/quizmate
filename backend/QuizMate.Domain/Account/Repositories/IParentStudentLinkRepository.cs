using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Account.Repositories
{
    public interface IParentStudentLinkRepository : IRepository<ParentStudentLink>
    {
        Task<ParentStudentLink?> FindByIdAsync(int id, CancellationToken cancellationToken);

        Task<ParentStudentLink?> FindPendingByInviteCodeAsync(string inviteCode, CancellationToken cancellationToken);

        Task<bool> HasActiveLinkAsync(int parentId, int studentId, CancellationToken cancellationToken);

        Task<ParentStudentLink?> FindActiveManagedChildLinkAsync(int parentId, int studentId, CancellationToken cancellationToken);

        Task<ParentStudentLink?> FindActiveManagedChildLinkByStudentIdAsync(int studentId, CancellationToken cancellationToken);

        IQueryable<ParentStudentLink> GetActiveByParentQuery(int parentId);

        IQueryable<ParentStudentLink> GetActiveByStudentQuery(int studentId);

        IQueryable<ParentStudentLink> GetAllActiveWithStudentsQuery();

        IQueryable<ParentStudentLink> GetActiveChildLinkQuery(int studentId, int parentId, bool isAdmin);
    }
}
