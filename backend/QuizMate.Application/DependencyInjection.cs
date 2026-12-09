using System.Reflection;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Quizzes;

namespace QuizMate.Application
{
    public static class DependencyInjection
    {
        /// <summary>Registers the dispatchers, feature services and handlers in QuizMate.Application.</summary>
        public static IServiceCollection AddApplication(this IServiceCollection services)
        {
            services.AddScoped<Dispatcher>();
            services.AddScoped<ICommandDispatcher>(sp => sp.GetRequiredService<Dispatcher>());
            services.AddScoped<IQueryDispatcher>(sp => sp.GetRequiredService<Dispatcher>());
            services.AddScoped<IDomainEventDispatcher, DomainEventDispatcher>();

            services.AddScoped<QuizCompletedHandler>();

            var assembly = typeof(DependencyInjection).Assembly;
            return services
                .AddFeatureServicesFromAssembly(assembly)
                .AddHandlersFromAssembly(assembly)
                .AddDomainEventHandlersFromAssembly(assembly);
        }

        private static IServiceCollection AddFeatureServicesFromAssembly(this IServiceCollection services, Assembly assembly)
        {
            var featureServices = assembly.GetTypes().Where(type =>
                type is { IsClass: true, IsAbstract: false, IsGenericTypeDefinition: false } &&
                typeof(IFeatureService).IsAssignableFrom(type));

            foreach (var featureService in featureServices)
            {
                services.AddScoped(featureService);
            }
            return services;
        }

        /// <summary>Registers every concrete ICommandHandler/IQueryHandler implementation in <paramref name="assembly"/> as scoped.</summary>
        public static IServiceCollection AddHandlersFromAssembly(this IServiceCollection services, Assembly assembly)
        {
            foreach (var (service, implementation) in FindHandlers(assembly))
            {
                services.AddScoped(service, implementation);
            }
            return services;
        }

        /// <summary>Registers every concrete IDomainEventHandler implementation in <paramref name="assembly"/> as scoped.</summary>
        public static IServiceCollection AddDomainEventHandlersFromAssembly(this IServiceCollection services, Assembly assembly)
        {
            foreach (var (service, implementation) in FindDomainEventHandlers(assembly))
            {
                services.AddScoped(service, implementation);
            }
            return services;
        }

        /// <summary>Every (domain event handler interface, implementation) pair in <paramref name="assembly"/>.</summary>
        public static IEnumerable<(Type Service, Type Implementation)> FindDomainEventHandlers(Assembly assembly) =>
            from type in assembly.GetTypes()
            where type is { IsClass: true, IsAbstract: false, IsGenericTypeDefinition: false }
            from service in type.GetInterfaces()
            where service.IsGenericType && service.GetGenericTypeDefinition() == typeof(IDomainEventHandler<>)
            select (service, type);

        /// <summary>Every (handler interface, implementation) pair in <paramref name="assembly"/>.</summary>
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
