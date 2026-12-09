using System.Reflection;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Domain.Common;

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

            var assembly = typeof(DependencyInjection).Assembly;
            return services
                .AddFeatureServicesFromAssembly(assembly)
                .AddDomainServicesFromAssembly(assembly)
                .AddHandlersFromAssembly(assembly)
                .AddDomainEventHandlersFromAssembly(assembly)
                .AddJobsFromAssembly(assembly);
        }

        /// <summary>Registers every concrete <see cref="BaseJob"/> in <paramref name="assembly"/> as scoped.</summary>
        public static IServiceCollection AddJobsFromAssembly(this IServiceCollection services, Assembly assembly)
        {
            var jobs = assembly.GetTypes().Where(type =>
                type is { IsClass: true, IsAbstract: false, IsGenericTypeDefinition: false } &&
                typeof(BaseJob).IsAssignableFrom(type));

            foreach (var job in jobs)
            {
                services.AddScoped(job);
            }
            return services;
        }

        private static IServiceCollection AddFeatureServicesFromAssembly(this IServiceCollection services, Assembly assembly)
        {
            var implementations = assembly.GetTypes().Where(type =>
                type is { IsClass: true, IsAbstract: false, IsGenericTypeDefinition: false } &&
                typeof(IFeatureService).IsAssignableFrom(type));

            foreach (var implementation in implementations)
            {
                var contracts = implementation.GetInterfaces().Where(contract =>
                    contract != typeof(IFeatureService) && typeof(IFeatureService).IsAssignableFrom(contract)).ToArray();

                if (contracts.Length != 1)
                {
                    throw new InvalidOperationException(
                        $"{implementation.FullName} must implement exactly one interface that extends {nameof(IFeatureService)}.");
                }

                services.AddScoped(contracts[0], implementation);
            }
            return services;
        }

        /// <summary>Registers every concrete <see cref="IDomainService"/> implementation in <paramref name="assembly"/> as scoped, under its one domain service interface.</summary>
        private static IServiceCollection AddDomainServicesFromAssembly(this IServiceCollection services, Assembly assembly)
        {
            var implementations = assembly.GetTypes().Where(type =>
                type is { IsClass: true, IsAbstract: false, IsGenericTypeDefinition: false } &&
                typeof(IDomainService).IsAssignableFrom(type));

            foreach (var implementation in implementations)
            {
                var contracts = implementation.GetInterfaces().Where(contract =>
                    contract != typeof(IDomainService) && typeof(IDomainService).IsAssignableFrom(contract)).ToArray();

                if (contracts.Length != 1)
                {
                    throw new InvalidOperationException(
                        $"{implementation.FullName} must implement exactly one interface that extends {nameof(IDomainService)}.");
                }

                services.AddScoped(contracts[0], implementation);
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
