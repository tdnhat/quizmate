using System.Collections.Concurrent;
using System.Reflection;
using QuizMate.Domain.Common;

namespace QuizMate.Application.Abstractions.Messaging
{
    internal sealed class DomainEventDispatcher : IDomainEventDispatcher
    {
        private readonly IServiceProvider _serviceProvider;

        public DomainEventDispatcher(IServiceProvider serviceProvider)
        {
            _serviceProvider = serviceProvider;
        }

        private delegate Task Dispatch(IServiceProvider serviceProvider, IDomainEvent domainEvent, CancellationToken cancellationToken);

        private static readonly MethodInfo DispatchToHandlersMethod =
            typeof(DomainEventDispatcher).GetMethod(nameof(DispatchToHandlersAsync), BindingFlags.NonPublic | BindingFlags.Static)!;

        private static readonly ConcurrentDictionary<Type, Dispatch> Dispatchers = new();

        public Task DispatchAsync(IDomainEvent domainEvent, CancellationToken cancellationToken)
        {
            ArgumentNullException.ThrowIfNull(domainEvent);
            var dispatch = Dispatchers.GetOrAdd(domainEvent.GetType(),
                eventType => DispatchToHandlersMethod.MakeGenericMethod(eventType).CreateDelegate<Dispatch>());
            return dispatch(_serviceProvider, domainEvent, cancellationToken);
        }

        private static async Task DispatchToHandlersAsync<TEvent>(
            IServiceProvider serviceProvider, IDomainEvent domainEvent, CancellationToken cancellationToken)
            where TEvent : IDomainEvent
        {
            foreach (var handler in serviceProvider.GetServices<IDomainEventHandler<TEvent>>())
            {
                await handler.HandleAsync((TEvent)domainEvent, cancellationToken);
            }
        }
    }
}
