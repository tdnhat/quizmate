using System.Linq.Expressions;

namespace QuizMate.Domain.Common
{
    /// <summary>
    /// Persistence of one aggregate. Services compose reads on <see cref="GetQuery()"/> and project them to responses;
    /// aggregate-specific lookups and predicates belong on the derived repository interface. Repositories never save:
    /// the use case commits through <c>IUnitOfWork</c>.
    /// </summary>
    public interface IRepository<TEntity> where TEntity : Entity
    {
        /// <summary>Every stored entity. Entities read from it are tracked, so a loaded entity can be changed and saved.</summary>
        IQueryable<TEntity> GetQuery();

        IQueryable<TEntity> GetQuery(Expression<Func<TEntity, bool>> predicate);

        void Add(TEntity entity);

        void Remove(TEntity entity);
    }
}
