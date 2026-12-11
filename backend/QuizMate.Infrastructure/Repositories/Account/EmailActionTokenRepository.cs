using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Account
{
    public sealed class EmailActionTokenRepository
        : Repository<EmailActionToken>, IEmailActionTokenRepository
    {
        public EmailActionTokenRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<EmailActionToken?> FindByTokenHashAsync(string tokenHash, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(token => token.TokenHash == tokenHash, cancellationToken);

        public Task<List<EmailActionToken>> GetPendingByUserAndActionAsync(int userId
            , EmailActionType actionType
            , CancellationToken cancellationToken) =>
            DbSet.Where(token => token.UserId == userId
                    && token.ActionType == actionType
                    && token.CompletedAt == null
                    && token.RevokedAt == null)
                .ToListAsync(cancellationToken);
    }
}
