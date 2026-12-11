namespace QuizMate.Domain.Common
{
    public abstract class Entity<TKey> : EntityBase
    {
        public virtual TKey Id { get; protected set; } = default!;
    }

    public abstract class Entity : Entity<int>
    {
    }
}
