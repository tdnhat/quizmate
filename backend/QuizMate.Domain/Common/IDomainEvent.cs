namespace QuizMate.Domain.Common
{
    /// <summary>Receives the raising entity's database-generated key after a successful save.</summary>
    public interface IDomainEventWithGeneratedId : IDomainEvent
    {
        IDomainEvent WithGeneratedId(int id);
    }

    public interface IDomainEvent
    {
    }
}
