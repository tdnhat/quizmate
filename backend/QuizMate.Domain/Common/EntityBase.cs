using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace QuizMate.Domain.Common
{
    public abstract class EntityBase : IEntityBase
    {
        private readonly List<IDomainEvent> _domainEvents = [];

        [NotMapped]
        [JsonIgnore]
        public virtual IReadOnlyCollection<IDomainEvent> DomainEvents => _domainEvents.AsReadOnly();

        public virtual IReadOnlyCollection<IDomainEvent> GetDomainEvents() => _domainEvents.AsReadOnly();

        public virtual void ClearDomainEvents() => _domainEvents.Clear();

        protected void AddDomainEvent(IDomainEvent domainEvent) => _domainEvents.Add(domainEvent);

        protected void RemoveDomainEvent(IDomainEvent domainEvent) => _domainEvents.Remove(domainEvent);
    }
}
