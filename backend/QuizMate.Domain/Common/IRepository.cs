using System.Linq.Expressions;

namespace QuizMate.Domain.Common
{
    /// <summary>
    /// Persistence contract for an entity. Services compose reads on <see cref="GetQuery()"/> and project to DTOs;
    /// aggregate-specific lookups and predicates belong on specialized repository interfaces. Repositories never save:
    /// the use case commits through <see cref="IUnitOfWork"/>.
    /// </summary>
    public interface IRepository<TEntity> where TEntity : class, IEntityBase
    {
        /// <summary>Every stored entity. Entities read from it are tracked, so a loaded entity can be changed and saved.</summary>
        IQueryable<TEntity> GetQuery();

        IQueryable<TEntity> GetQuery(Expression<Func<TEntity, bool>> predicate);

        Task<TEntity?> GetAsync(Expression<Func<TEntity, bool>> predicate, CancellationToken cancellationToken = default);

        Task<TEntity?> GetWithIncludeAsync(
            Expression<Func<TEntity, bool>> predicate,
            IEnumerable<Expression<Func<TEntity, object>>> includes,
            bool asSplitQuery = false,
            CancellationToken cancellationToken = default);

        Task<List<TEntity>> GetListAsync(Expression<Func<TEntity, bool>> predicate, CancellationToken cancellationToken = default);

        Task<List<TEntity>> GetAllAsync(CancellationToken cancellationToken = default);

        Task<bool> AnyAsync(Expression<Func<TEntity, bool>> predicate, CancellationToken cancellationToken = default);

        void Add(TEntity entity);

        void AddRange(IEnumerable<TEntity> entities);

        void Update(TEntity entity);

        void UpdateRange(IEnumerable<TEntity> entities);

        void Remove(TEntity entity);

        void RemoveRange(IEnumerable<TEntity> entities);

        Task LoadReferenceAsync<TProperty>(
            TEntity entity,
            Expression<Func<TEntity, TProperty?>> propertyExpression,
            CancellationToken cancellationToken = default)
            where TProperty : class;

        Task LoadCollectionAsync<TProperty>(
            TEntity entity,
            Expression<Func<TEntity, IEnumerable<TProperty>>> propertyExpression,
            CancellationToken cancellationToken = default)
            where TProperty : class;

        IQueryable<TProperty> QueryCollection<TProperty>(
            TEntity entity,
            Expression<Func<TEntity, IEnumerable<TProperty>>> propertyExpression,
            Expression<Func<TProperty, bool>>? filterExpression = null)
            where TProperty : class;
    }
}
