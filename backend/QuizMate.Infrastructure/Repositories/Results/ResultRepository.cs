using QuizMate.Domain.Results.Entities;
using QuizMate.Domain.Results.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Results
{
    public sealed class ResultRepository
        : Repository<Result>, IResultRepository
    {
        public ResultRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }
    }
}
