using System.Reflection;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.Extensions.Options;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Application.Interfaces;
using QuizMate.Domain.Common;
using QuizMate.Infrastructure.Caching;
using QuizMate.Infrastructure.Caching.Service;
using QuizMate.Infrastructure.Data;
using QuizMate.Infrastructure.Data.Interceptors;
using QuizMate.Infrastructure.Data.Translators;
using QuizMate.Infrastructure.Hangfire;
using QuizMate.Infrastructure.Http;
using QuizMate.Infrastructure.Repositories;
using QuizMate.Infrastructure.Services;
using QuizMate.Infrastructure.Settings;
using QuizMate.Infrastructure.Tracing;

namespace QuizMate.Infrastructure
{
    public static class DependencyInjection
    {
        /// <summary>
        /// Registers infrastructure configuration and services for persistence, the Redis cache, tokens, image storage, and the AI client.
        /// </summary>
        public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
        {
            // The provider is chosen when building the host and reused during initialization.
            var imageStorage = configuration.GetSection(ImageStorageSettings.SectionName).Get<ImageStorageSettings>()
                ?? new ImageStorageSettings();
            services.AddSingleton(Options.Create(imageStorage));

            services.Configure<ConnectionStringsSettings>(configuration.GetSection(ConnectionStringsSettings.SectionName));
            services.Configure<DatabaseSettings>(configuration.GetSection(DatabaseSettings.SectionName));
            services.Configure<JwtSettings>(configuration.GetSection(JwtSettings.SectionName));

            services.AddSingleton(TimeProvider.System);
            services.AddPersistence();
            services.AddDistributedCache(configuration);
            services.Configure<RateLimitSettings>(configuration.GetSection(RateLimitSettings.SectionName));
            services.AddScoped<IRateLimitService, RateLimitService>();
            services.AddBackgroundJobs(configuration);
            services.AddTracing(configuration);

            services.AddScoped<ITokenService, TokenService>();
            services.AddScoped<IWebSocketConnectionStore, RedisWebSocketConnectionStore>();
            if (imageStorage.UsesS3)
            {
                services.Configure<S3Settings>(configuration.GetSection(S3Settings.SectionName));
                services.AddSingleton<S3ImageStorageService>();
                services.AddSingleton<IImageStorage>(sp => sp.GetRequiredService<S3ImageStorageService>());
            }
            else
            {
                services.Configure<CloudinarySettings>(configuration.GetSection(CloudinarySettings.SectionName));
                services.AddScoped<IImageStorage, CloudinaryService>();
            }

            services.Configure<QuizAiServiceSettings>(configuration.GetSection(QuizAiServiceSettings.SectionName));
            services.AddTransient<QuizAiServiceHmacHandler>();
            services.AddHttpClient<IQuizAiService, QuizAiService>()
                .AddHttpMessageHandler<QuizAiServiceHmacHandler>();

            return services;
        }

        /// <summary>
        /// Registers <see cref="ApplicationDbContext"/> with lazy-loading proxies, PostgreSQL retry-on-failure,
        /// audit timestamp stamping, the background job flush when jobs are enabled, <see cref="IDbFactory"/>, <see cref="IUnitOfWork"/>, open-generic
        /// <see cref="IRepository{TEntity}"/>, and all concrete repository implementations.
        /// </summary>
        private static IServiceCollection AddPersistence(this IServiceCollection services)
        {
            AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);
            AppContext.SetSwitch("Npgsql.DisableDateTimeInfinityConversions", true);

            services.AddScoped<AuditSaveChangesInterceptor>();
            services.AddScoped<AccountUniquenessSaveChangesInterceptor>();

            services.AddDbContext<ApplicationDbContext>((serviceProvider, options) =>
            {
                var connection = serviceProvider.GetRequiredService<IOptions<ConnectionStringsSettings>>().Value;
                options.UseLazyLoadingProxies();
                options.UseNpgsql(connection.DefaultConnection, builder =>
                {
                    builder.EnableRetryOnFailure(
                        maxRetryCount: 3,
                        maxRetryDelay: TimeSpan.FromSeconds(5),
                        errorCodesToAdd: null);
                });
                options.AddInterceptors(
                    serviceProvider.GetRequiredService<AuditSaveChangesInterceptor>(),
                    serviceProvider.GetRequiredService<AccountUniquenessSaveChangesInterceptor>());

                // Registered only when background jobs are enabled
                var jobFlushInterceptor = serviceProvider.GetService<TransactionalJobFlushInterceptor>();
                if (jobFlushInterceptor != null)
                {
                    options.AddInterceptors(jobFlushInterceptor);
                }
                options.ReplaceService<IRelationalSqlTranslatingExpressionVisitorFactory, CaseInsensitiveSqlTranslatingExpressionVisitorFactory>();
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
