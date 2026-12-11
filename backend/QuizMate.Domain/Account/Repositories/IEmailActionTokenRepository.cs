using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Account.Repositories
{
    public interface IEmailActionTokenRepository : IRepository<EmailActionToken>
    {
        Task<EmailActionToken?> FindByTokenHashAsync(string tokenHash, CancellationToken cancellationToken);

        Task<List<EmailActionToken>> GetPendingByUserAndActionAsync(int userId
            , EmailActionType actionType
            , CancellationToken cancellationToken);
    }
}
