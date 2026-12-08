namespace QuizMate.Domain.Common
{
    /// <summary>
    /// Entities whose CreatedAt is stamped by the DbContext when they are first saved.
    /// UpdatedAt is added together with the Phase 4 schema migration.
    /// </summary>
    public interface IAuditableEntity
    {
        DateTime CreatedAt { get; set; }
    }
}
