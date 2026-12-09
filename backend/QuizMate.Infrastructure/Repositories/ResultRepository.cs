using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories
{
    public class ResultRepository(IDbFactory dbFactory) : Repository<Result>(dbFactory), IResultRepository
    {
        public Task<List<T>> ListAsync<T>(int? userId, Expression<Func<Result, T>> selection, CancellationToken cancellationToken)
        {
            var results = DbSet.AsNoTracking();
            if (userId != null)
            {
                results = results.Where(r => r.AppUserId == userId);
            }
            return results.Select(selection).ToListAsync(cancellationToken);
        }

        public Task<T?> FindByIdAsync<T>(int id, int? userId, Expression<Func<Result, T>> selection, CancellationToken cancellationToken)
        {
            var results = DbSet.AsNoTracking().Where(r => r.Id == id);
            if (userId != null)
            {
                results = results.Where(r => r.AppUserId == userId);
            }
            return results.Select(selection).FirstOrDefaultAsync(cancellationToken);
        }

        public Task<bool> ExistsAsync(int id, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(r => r.Id == id, cancellationToken);
    }
}
