using System.Reflection;
using QuizMate.Domain.Common;

namespace QuizMate.Infrastructure
{
    public static class DependencyInjection
    {
        /// <summary>
        /// Registers every <see cref="Repositories.Repository{TEntity}"/> implementation in QuizMate.Infrastructure as scoped,
        /// once for each of its repository interfaces.
        /// </summary>
        public static IServiceCollection AddRepositories(this IServiceCollection services)
        {
            foreach (var (service, implementation) in FindRepositories(typeof(DependencyInjection).Assembly))
            {
                services.AddScoped(service, implementation);
            }
            return services;
        }

        /// <summary>Every (repository interface, implementation) pair in <paramref name="assembly"/>.</summary>
        public static IEnumerable<(Type Service, Type Implementation)> FindRepositories(Assembly assembly) =>
            from type in assembly.GetTypes()
            where type is { IsClass: true, IsAbstract: false, IsGenericTypeDefinition: false }
            from service in type.GetInterfaces()
            where service.GetInterfaces().Any(IsRepositoryInterface)
            select (service, type);

        private static bool IsRepositoryInterface(Type type) =>
            type.IsGenericType && type.GetGenericTypeDefinition() == typeof(IRepository<>);
    }
}
