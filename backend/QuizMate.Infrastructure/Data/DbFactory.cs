using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.Extensions.DependencyInjection;

namespace QuizMate.Infrastructure.Data
{
    /// <summary>
    /// Resolves the scoped <typeparamref name="TContext"/> lazily for the unit of work and repositories.
    /// DI owns and disposes the scoped context; this factory does not dispose it.
    /// </summary>
    public sealed class DbFactory<TContext> : IDbFactory<TContext>
        where TContext : DbContext
    {
        private readonly IServiceProvider _serviceProvider;

        private TContext? _dbContext;

        public DbFactory(IServiceProvider serviceProvider)
        {
            _serviceProvider = serviceProvider;
        }

        public TContext DbContext => _dbContext ??= _serviceProvider.GetRequiredService<TContext>();

        public DbSet<TEntity> Set<TEntity>() where TEntity : class => DbContext.Set<TEntity>();

        public EntityEntry<TEntity> Entry<TEntity>(TEntity entity) where TEntity : class => DbContext.Entry(entity);
    }
}
