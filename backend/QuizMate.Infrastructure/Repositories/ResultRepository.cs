using QuizMate.Domain.Entities;
using QuizMate.Domain.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories
{
    public class ResultRepository : Repository<Result>, IResultRepository
    {
        public ResultRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

    }
}
