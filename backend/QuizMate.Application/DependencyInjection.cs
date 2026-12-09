using System.Reflection;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Account;
using QuizMate.Application.Categories;
using QuizMate.Application.Quizzes;
using QuizMate.Application.QuizSessions;
using QuizMate.Application.Results;
using QuizMate.Application.SavedQuizzes;

namespace QuizMate.Application
{
    public static class DependencyInjection
    {
        /// <summary>Registers the dispatchers and every command/query handler in QuizMate.Application.</summary>
        public static IServiceCollection AddApplication(this IServiceCollection services)
        {
            services.AddScoped<Dispatcher>();
            services.AddScoped<ICommandDispatcher>(sp => sp.GetRequiredService<Dispatcher>());
            services.AddScoped<IQueryDispatcher>(sp => sp.GetRequiredService<Dispatcher>());

            // Feature services: the use-case logic behind each feature's handlers
            services.AddScoped<CategoryService>();
            services.AddScoped<SavedQuizService>();
            services.AddScoped<ResultService>();
            services.AddScoped<QuizService>();
            services.AddScoped<QuizCompletedHandler>();
            services.AddScoped<AccountService>();
            services.AddScoped<QuizSessionService>();

            return services.AddHandlersFromAssembly(typeof(DependencyInjection).Assembly);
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
