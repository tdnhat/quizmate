using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories
{
    public class ResultRepository(ApplicationDbContext context) : IResultRepository
    {
        public Task<List<T>> ListAsync<T>(string? userId, Expression<Func<Result, T>> selection, CancellationToken cancellationToken)
        {
            var results = context.Results.AsNoTracking();
            if (userId != null)
            {
                results = results.Where(r => r.AppUserId == userId);
            }
            return results.Select(selection).ToListAsync(cancellationToken);
        }

        public Task<T?> FindByIdAsync<T>(string id, string? userId, Expression<Func<Result, T>> selection, CancellationToken cancellationToken)
        {
            var results = context.Results.AsNoTracking().Where(r => r.Id == id);
            if (userId != null)
            {
                results = results.Where(r => r.AppUserId == userId);
            }
            return results.Select(selection).FirstOrDefaultAsync(cancellationToken);
        }

        public Task<bool> ExistsAsync(string id, CancellationToken cancellationToken) =>
            context.Results.AnyAsync(r => r.Id == id, cancellationToken);

        public void Add(Result result) => context.Results.Add(result);
    }
}
