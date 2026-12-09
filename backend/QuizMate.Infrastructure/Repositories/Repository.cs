using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Common;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories
{
    /// <summary>
    /// EF Core implementation of <see cref="IRepository{TEntity}"/> backed by <see cref="IDbFactory"/>.
    /// Registered as open-generic <c>IRepository&lt;&gt;</c>; specialized repositories derive from it and are
    /// registered automatically by <c>AddRepositories</c>.
    /// </summary>
    public class Repository<TEntity> : IRepository<TEntity>
        where TEntity : class, IEntityBase
    {
        private readonly IDbFactory _dbFactory;
        private DbSet<TEntity>? _dbSet;

        public Repository(IDbFactory dbFactory)
        {
            _dbFactory = dbFactory;
        }

        protected IDbFactory DbFactory => _dbFactory;

        protected DbSet<TEntity> DbSet => _dbSet ??= DbFactory.Set<TEntity>();

        public virtual IQueryable<TEntity> GetQuery() => DbSet;

        public virtual IQueryable<TEntity> GetQuery(Expression<Func<TEntity, bool>> predicate) =>
            GetQuery().Where(predicate);

        public virtual Task<TEntity?> GetAsync(
            Expression<Func<TEntity, bool>> predicate,
            CancellationToken cancellationToken = default) =>
            GetQuery().FirstOrDefaultAsync(predicate, cancellationToken);

        public virtual Task<TEntity?> GetWithIncludeAsync(
            Expression<Func<TEntity, bool>> predicate,
            IEnumerable<Expression<Func<TEntity, object>>> includes,
            bool asSplitQuery = false,
            CancellationToken cancellationToken = default)
        {
            IQueryable<TEntity> query = GetQuery(predicate);
            foreach (var include in includes)
            {
                query = query.Include(include);
            }

            if (asSplitQuery)
            {
                query = query.AsSplitQuery();
            }

            return query.FirstOrDefaultAsync(cancellationToken);
        }

        public virtual Task<List<TEntity>> GetListAsync(
            Expression<Func<TEntity, bool>> predicate,
            CancellationToken cancellationToken = default) =>
            GetQuery(predicate).ToListAsync(cancellationToken);

        public virtual Task<List<TEntity>> GetAllAsync(CancellationToken cancellationToken = default) =>
            GetQuery().ToListAsync(cancellationToken);

        public virtual Task<bool> AnyAsync(
            Expression<Func<TEntity, bool>> predicate,
            CancellationToken cancellationToken = default) =>
            GetQuery().AnyAsync(predicate, cancellationToken);

        public virtual void Add(TEntity entity) => DbSet.Add(entity);

        public virtual void AddRange(IEnumerable<TEntity> entities) => DbSet.AddRange(entities);

        public virtual void Update(TEntity entity) => DbSet.Update(entity);

        public virtual void UpdateRange(IEnumerable<TEntity> entities) => DbSet.UpdateRange(entities);

        public virtual void Remove(TEntity entity) => DbSet.Remove(entity);

        public virtual void RemoveRange(IEnumerable<TEntity> entities) => DbSet.RemoveRange(entities);

        public virtual Task LoadReferenceAsync<TProperty>(
            TEntity entity,
            Expression<Func<TEntity, TProperty?>> propertyExpression,
            CancellationToken cancellationToken = default)
            where TProperty : class =>
            DbFactory.Entry(entity).Reference(propertyExpression).LoadAsync(cancellationToken);

        public virtual Task LoadCollectionAsync<TProperty>(
            TEntity entity,
            Expression<Func<TEntity, IEnumerable<TProperty>>> propertyExpression,
            CancellationToken cancellationToken = default)
            where TProperty : class =>
            DbFactory.Entry(entity).Collection(propertyExpression).LoadAsync(cancellationToken);

        public virtual IQueryable<TProperty> QueryCollection<TProperty>(
            TEntity entity,
            Expression<Func<TEntity, IEnumerable<TProperty>>> propertyExpression,
            Expression<Func<TProperty, bool>>? filterExpression = null)
            where TProperty : class
        {
            var query = DbFactory.Entry(entity).Collection(propertyExpression).Query();
            return filterExpression is null ? query : query.Where(filterExpression);
        }
    }
}
