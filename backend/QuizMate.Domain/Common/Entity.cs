namespace QuizMate.Domain.Common
{
    /// <summary>
    /// Base type for entities with a strongly-typed identifier and domain event tracking.
    /// </summary>
    public abstract class Entity<TKey> : EntityBase
    {
        public virtual TKey Id { get; protected set; } = default!;
    }

    /// <summary>
    /// Base type for entities with a PostgreSQL-generated integer identity.
    /// </summary>
    public abstract class Entity : Entity<int>
    {
    }
}
