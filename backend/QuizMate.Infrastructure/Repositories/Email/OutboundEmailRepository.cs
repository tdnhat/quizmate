using QuizMate.Domain.Email.Entities;
using QuizMate.Domain.Email.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Email
{
    public sealed class OutboundEmailRepository
        : Repository<OutboundEmail>, IOutboundEmailRepository
    {
        public OutboundEmailRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }
    }
}
