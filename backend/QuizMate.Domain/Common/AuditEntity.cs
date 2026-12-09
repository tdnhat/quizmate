namespace QuizMate.Domain.Common
{
    public abstract class AuditEntity<TKey> : Entity<TKey>, IAuditableEntity
    {
        public virtual DateTime CreatedAt { get; protected set; }

        public virtual void SetCreatedAt(DateTime createdAt) => CreatedAt = createdAt;
    }

    public abstract class AuditEntity : AuditEntity<int>
    {
    }

    public abstract class FullAuditEntity<TKey> : AuditEntity<TKey>, IFullAuditableEntity
    {
        public virtual DateTime? UpdatedAt { get; protected set; }

        public virtual void SetUpdatedAt(DateTime updatedAt) => UpdatedAt = updatedAt;
    }

    public abstract class FullAuditEntity : FullAuditEntity<int>
    {
    }
}
