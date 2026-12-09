namespace QuizMate.Domain.Common
{
    /// <summary>
    /// Base type of an aggregate root in the reference layout: a PostgreSQL-generated integer identity and the domain
    /// events its behaviour methods raise. <c>IUnitOfWork.SaveChangesAsync</c> publishes the events in the transaction
    /// that saves the entity.
    /// </summary>
    public abstract class Entity
    {
        private readonly List<IDomainEvent> _domainEvents = [];

        public int Id { get; private set; }

        /// <summary>Events raised since the entity was loaded or last saved.</summary>
        public IReadOnlyList<IDomainEvent> GetDomainEvents() => _domainEvents;

        public void ClearDomainEvents() => _domainEvents.Clear();

        protected void AddDomainEvent(IDomainEvent domainEvent) => _domainEvents.Add(domainEvent);
    }
}
