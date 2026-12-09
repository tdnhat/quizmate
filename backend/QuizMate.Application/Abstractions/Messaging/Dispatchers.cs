using System.Collections.Concurrent;
using System.Reflection;

namespace QuizMate.Application.Abstractions.Messaging
{
    /// <summary>Resolves the single handler registered for a command or query and invokes it.</summary>
    internal sealed class Dispatcher : ICommandDispatcher, IQueryDispatcher
    {
        private readonly IServiceProvider _serviceProvider;

        private static readonly ConcurrentDictionary<(Type Message, Type Response, Type Handler), (Type Service, MethodInfo Handle)> Cache = new();

        public Dispatcher(IServiceProvider serviceProvider)
        {
            _serviceProvider = serviceProvider;
        }

        public Task<TResponse> SendAsync<TResponse>(ICommand<TResponse> command, CancellationToken cancellationToken = default) =>
            DispatchAsync<TResponse>(command, typeof(ICommandHandler<,>), cancellationToken);

        public Task<TResponse> QueryAsync<TResponse>(IQuery<TResponse> query, CancellationToken cancellationToken = default) =>
            DispatchAsync<TResponse>(query, typeof(IQueryHandler<,>), cancellationToken);

        private async Task<TResponse> DispatchAsync<TResponse>(object message, Type handlerDefinition, CancellationToken cancellationToken)
        {
            ArgumentNullException.ThrowIfNull(message);
            var (service, handle) = Cache.GetOrAdd((message.GetType(), typeof(TResponse), handlerDefinition), key =>
            {
                var serviceType = key.Handler.MakeGenericType(key.Message, key.Response);
                return (serviceType, serviceType.GetMethod("HandleAsync")!);
            });

            var handler = _serviceProvider.GetService(service)
                ?? throw new InvalidOperationException($"No handler is registered for {message.GetType().Name}.");
            try
            {
                return await (Task<TResponse>)handle.Invoke(handler, [message, cancellationToken])!;
            }
            catch (TargetInvocationException ex) when (ex.InnerException != null)
            {
                System.Runtime.ExceptionServices.ExceptionDispatchInfo.Capture(ex.InnerException).Throw();
                throw;
            }
        }
    }
}
