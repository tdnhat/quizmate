namespace QuizMate.Domain.Common
{
    public interface IAuditableEntity
    {
        DateTime CreatedAt { get; }

        void SetCreatedAt(DateTime createdAt);
    }

    public interface IFullAuditableEntity : IAuditableEntity
    {
        DateTime? UpdatedAt { get; }

        void SetUpdatedAt(DateTime updatedAt);
    }
}
