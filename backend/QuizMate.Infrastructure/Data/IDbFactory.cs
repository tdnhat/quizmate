using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;

namespace QuizMate.Infrastructure.Data
{
    public interface IDbFactory
    {
        DbSet<TEntity> Set<TEntity>() where TEntity : class;

        EntityEntry<TEntity> Entry<TEntity>(TEntity entity) where TEntity : class;
    }

    public interface IDbFactory<out TContext> : IDbFactory
        where TContext : DbContext
    {
        TContext DbContext { get; }
    }
}
