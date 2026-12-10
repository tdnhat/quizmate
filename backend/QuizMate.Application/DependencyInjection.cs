using System.Reflection;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Leaderboards;
using QuizMate.Application.Leaderboards.Realtime;
using QuizMate.Application.QuizSessions.Realtime;
using QuizMate.Application.Quizzes.Publishing;
using QuizMate.Application.Quizzes.Realtime;

namespace QuizMate.Application
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddApplication(this IServiceCollection services)
        {
            services.AddScoped<IQuizSessionRealtimePusher, QuizSessionRealtimePusher>();
            services.AddScoped<IQuizLeaderboardRealtimePusher, QuizLeaderboardRealtimePusher>();
            services.AddScoped<IQuizLeaderboardRebuilder, QuizLeaderboardRebuilder>();
            services.AddScoped<IQuizLeaderboardEntryReader, QuizLeaderboardEntryReader>();
            services.AddScoped<IQuizPublishRealtimePusher, QuizPublishRealtimePusher>();
            services.AddScoped<IQuizPublisher, QuizPublisher>();
            services.AddScoped<Dispatcher>();
            services.AddScoped<ICommandDispatcher>(sp => sp.GetRequiredService<Dispatcher>());
            services.AddScoped<IQueryDispatcher>(sp => sp.GetRequiredService<Dispatcher>());
            services.AddScoped<IDomainEventDispatcher, DomainEventDispatcher>();

            var assembly = typeof(DependencyInjection).Assembly;
            return services
                .AddFeatureServicesFromAssembly(assembly)
                .AddHandlersFromAssembly(assembly)
                .AddDomainEventHandlersFromAssembly(assembly)
                .AddJobsFromAssembly(assembly);
        }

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
