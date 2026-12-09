namespace QuizMate.Domain.Common
{
    public interface IEntityBase
    {
        IReadOnlyCollection<IDomainEvent> GetDomainEvents();

        void ClearDomainEvents();
    }
}
