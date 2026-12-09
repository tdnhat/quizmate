namespace QuizMate.Domain.Common
{
    /// <summary>
    /// A fact raised by an entity's behaviour method. Declare it as a sealed record that carries identifiers, never entities.
    /// </summary>
    public interface IDomainEvent
    {
    }
}
