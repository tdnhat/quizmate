using System.Reflection;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Interfaces;
using QuizMate.Domain.Common;
using QuizMate.Infrastructure.Data;
using QuizMate.Infrastructure.Data.Interceptors;
using QuizMate.Infrastructure.Repositories;
using QuizMate.Infrastructure.Services;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure
{
    public static class DependencyInjection
    {
        /// <summary>
        /// Validates infrastructure configuration and registers persistence, token, image storage, and AI client services.
        /// </summary>
        public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
        {
            var useS3ImageStorage = UsesS3ImageStorage(configuration);

            var requiredSettings = new List<string> { "ConnectionStrings:DefaultConnection", "JWT:SigningKey" };
            requiredSettings.AddRange(useS3ImageStorage
                ? S3ImageStorageService.RequiredSettings
                : ["Cloudinary:ApiKey", "Cloudinary:ApiSecret"]);

            var missingSettings = requiredSettings
                .Where(key => string.IsNullOrWhiteSpace(configuration[key]))
                .ToList();
            if (missingSettings.Count > 0)
            {
                throw new InvalidOperationException(
                    $"Missing required configuration: {string.Join(", ", missingSettings)}. " +
                    "Set them as environment variables (use '__' instead of ':'), e.g. JWT__SigningKey.");
            }

            services.AddSingleton(TimeProvider.System);
            services.AddPersistence(configuration.GetConnectionString("DefaultConnection")!);

            services.AddScoped<ITokenService, TokenService>();
            if (useS3ImageStorage)
            {
                services.AddSingleton<S3ImageStorageService>();
                services.AddSingleton<IImageStorage>(sp => sp.GetRequiredService<S3ImageStorageService>());
            }
            else
            {
                services.AddScoped<IImageStorage, CloudinaryService>();
            }

            services.Configure<QuizAiServiceSettings>(configuration.GetSection("QuizAiService"));
            services.AddHttpClient<IQuizAiService, QuizAiService>();

            return services;
        }

        internal static bool UsesS3ImageStorage(IConfiguration configuration) =>
            string.Equals(configuration["ImageStorage:Provider"], "S3", StringComparison.OrdinalIgnoreCase);

        /// <summary>
        /// Registers <see cref="ApplicationDbContext"/> with lazy-loading proxies, PostgreSQL retry-on-failure,
        /// audit timestamp stamping, <see cref="IDbFactory"/>, <see cref="IUnitOfWork"/>, open-generic
        /// <see cref="IRepository{TEntity}"/>, and all concrete repository implementations.
        /// </summary>
        public static IServiceCollection AddPersistence(this IServiceCollection services, string connectionString)
        {
            AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);
            AppContext.SetSwitch("Npgsql.DisableDateTimeInfinityConversions", true);

            services.AddScoped<AuditSaveChangesInterceptor>();

            services.AddDbContext<ApplicationDbContext>((serviceProvider, options) =>
            {
                options.UseLazyLoadingProxies();
                options.UseNpgsql(connectionString, builder =>
                {
                    builder.EnableRetryOnFailure(
                        maxRetryCount: 3,
                        maxRetryDelay: TimeSpan.FromSeconds(5),
                        errorCodesToAdd: null);
                });
                options.AddInterceptors(serviceProvider.GetRequiredService<AuditSaveChangesInterceptor>());
            });

            services.AddScoped<DbFactory<ApplicationDbContext>>();
            services.AddScoped<IDbFactory<ApplicationDbContext>>(sp => sp.GetRequiredService<DbFactory<ApplicationDbContext>>());
            services.AddScoped<IDbFactory>(sp => sp.GetRequiredService<DbFactory<ApplicationDbContext>>());

            services.AddScoped<IUnitOfWork, UnitOfWorkBase<ApplicationDbContext>>();
            services.AddScoped(typeof(IRepository<>), typeof(Repository<>));

            return services.AddRepositories();
        }

        /// <summary>
        /// Registers every <see cref="Repository{TEntity}"/> implementation in QuizMate.Infrastructure as scoped,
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
