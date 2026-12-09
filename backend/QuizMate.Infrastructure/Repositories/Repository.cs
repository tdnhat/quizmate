using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Common;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories
{
    /// <summary>
    /// EF Core implementation of <see cref="IRepository{TEntity}"/>. Derive an aggregate's repository from it;
    /// <c>AddRepositories</c> registers the derived class for its interfaces.
    /// </summary>
    public abstract class Repository<TEntity>(ApplicationDbContext context) : IRepository<TEntity>
        where TEntity : Entity
    {
        protected ApplicationDbContext Context { get; } = context;

        protected DbSet<TEntity> DbSet => Context.Set<TEntity>();

        public virtual IQueryable<TEntity> GetQuery() => DbSet;

        public IQueryable<TEntity> GetQuery(Expression<Func<TEntity, bool>> predicate) => GetQuery().Where(predicate);

        public void Add(TEntity entity) => DbSet.Add(entity);

        public void Remove(TEntity entity) => DbSet.Remove(entity);
    }
}
