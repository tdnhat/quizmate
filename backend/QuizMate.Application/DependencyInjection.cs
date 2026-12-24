using System.Reflection;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Application.AiChat.Commands.AiMessages;

namespace QuizMate.Application
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddApplication(this IServiceCollection services)
        {
            services.AddScoped<Dispatcher>();
            services.AddScoped<ICommandDispatcher>(sp => sp.GetRequiredService<Dispatcher>());
            services.AddScoped<IQueryDispatcher>(sp => sp.GetRequiredService<Dispatcher>());
            services.AddScoped<IDomainEventDispatcher, DomainEventDispatcher>();
            services.AddScoped<ISendAiMessageService, SendAiMessageService>();

            var assembly = typeof(DependencyInjection).Assembly;
            return services
                .AddScopedServicesFromAssembly<IFeatureService>(assembly)
                .AddScopedServicesFromAssembly<IBackgroundJobService>(assembly)
                .AddScopedServicesFromAssembly<IRealtimePusher>(assembly)
                .AddHandlersFromAssembly(assembly)
                .AddDomainEventHandlersFromAssembly(assembly)
                .AddJobsFromAssembly(assembly);
        }

        public static IServiceCollection AddJobsFromAssembly(this IServiceCollection services, Assembly assembly)
        {
            foreach (var job in FindJobs(assembly))
            {
                services.AddScoped(job);
            }
            return services;
        }

        public static IEnumerable<Type> FindJobs(Assembly assembly) =>
            assembly.GetTypes().Where(type =>
                type is { IsClass: true, IsAbstract: false, ContainsGenericParameters: false } &&
                typeof(BaseJob).IsAssignableFrom(type));

        private static IServiceCollection AddScopedServicesFromAssembly<TMarker>(this IServiceCollection services, Assembly assembly)
        {
            var marker = typeof(TMarker);
            var implementations = assembly.GetTypes().Where(type =>
                type is { IsClass: true, IsAbstract: false, IsGenericTypeDefinition: false } &&
                marker.IsAssignableFrom(type));

            foreach (var implementation in implementations)
            {
                var contracts = implementation.GetInterfaces().Where(contract =>
                    contract != marker && marker.IsAssignableFrom(contract)).ToArray();

                if (contracts.Length != 1)
                {
                    throw new InvalidOperationException(
                        $"{implementation.FullName} must implement exactly one interface that extends {marker.Name}.");
                }

                services.AddScoped(contracts[0], implementation);
            }
            return services;
        }

        public static IServiceCollection AddHandlersFromAssembly(this IServiceCollection services, Assembly assembly)
        {
            foreach (var (service, implementation) in FindHandlers(assembly))
            {
                services.AddScoped(service, implementation);
            }
            return services;
        }

        public static IServiceCollection AddDomainEventHandlersFromAssembly(this IServiceCollection services, Assembly assembly)
        {
            foreach (var (service, implementation) in FindDomainEventHandlers(assembly))
            {
                services.AddScoped(service, implementation);
            }
            return services;
        }

        public static IEnumerable<(Type Service, Type Implementation)> FindDomainEventHandlers(Assembly assembly) =>
            from type in assembly.GetTypes()
            where type is { IsClass: true, IsAbstract: false, IsGenericTypeDefinition: false }
            from service in type.GetInterfaces()
            where service.IsGenericType && service.GetGenericTypeDefinition() == typeof(IDomainEventHandler<>)
            select (service, type);

        public static IEnumerable<(Type Service, Type Implementation)> FindHandlers(Assembly assembly) =>
            from type in assembly.GetTypes()
            where type is { IsClass: true, IsAbstract: false, IsGenericTypeDefinition: false }
            from service in type.GetInterfaces()
            where service.IsGenericType && IsHandlerDefinition(service.GetGenericTypeDefinition())
            select (service, type);

        public static bool IsHandlerDefinition(Type definition) =>
            definition == typeof(ICommandHandler<,>) || definition == typeof(IQueryHandler<,>);
    }
}
