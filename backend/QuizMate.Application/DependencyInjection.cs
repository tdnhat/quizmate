using System.Reflection;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Account;
using QuizMate.Application.Categories;
using QuizMate.Application.Quizzes.Commands.QuizReviews;
using QuizMate.Application.Quizzes.Queries.QuizReviews;
using QuizMate.Application.Quizzes;
using QuizMate.Application.QuizSessions;
using QuizMate.Application.Results;
using QuizMate.Application.SavedQuizzes;

namespace QuizMate.Application
{
    public static class DependencyInjection
    {
        /// <summary>Registers the dispatchers, every command/query handler and every domain event handler in QuizMate.Application.</summary>
        public static IServiceCollection AddApplication(this IServiceCollection services)
        {
            services.AddScoped<Dispatcher>();
            services.AddScoped<ICommandDispatcher>(sp => sp.GetRequiredService<Dispatcher>());
            services.AddScoped<IQueryDispatcher>(sp => sp.GetRequiredService<Dispatcher>());
            services.AddScoped<IDomainEventDispatcher, DomainEventDispatcher>();

            // Feature services: the use-case logic behind each feature's handlers
            services.AddScoped<CategoryService>();
            services.AddScoped<SavedQuizService>();
            services.AddScoped<ResultService>();
            services.AddScoped<QuizService>();
            services.AddScoped<QuizCompletedHandler>();
            services.AddScoped<AccountService>();
            services.AddScoped<QuizSessionService>();
            services.AddScoped<QuizReviewCommandService>();
            services.AddScoped<QuizReviewQueryService>();

            return services
                .AddHandlersFromAssembly(typeof(DependencyInjection).Assembly)
                .AddDomainEventHandlersFromAssembly(typeof(DependencyInjection).Assembly);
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
