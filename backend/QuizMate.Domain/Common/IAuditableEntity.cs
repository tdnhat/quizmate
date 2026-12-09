namespace QuizMate.Domain.Common
{
    /// <summary>
    /// Entities whose creation timestamp is stamped automatically on insert.
    /// </summary>
    public interface IAuditableEntity
    {
        DateTime CreatedAt { get; }

        void SetCreatedAt(DateTime createdAt);
    }

    /// <summary>
    /// Entities whose creation and modification timestamps are stamped automatically.
    /// </summary>
    public interface IFullAuditableEntity : IAuditableEntity
    {
        DateTime? UpdatedAt { get; }

        void SetUpdatedAt(DateTime updatedAt);
    }
}
