using System.Reflection;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.Extensions.Options;
using QuizMate.Application.Abstractions.Email;
using QuizMate.Application.Interfaces;
using QuizMate.Domain.Common;
using QuizMate.Infrastructure.Caching;
using QuizMate.Infrastructure.Data;
using QuizMate.Infrastructure.Data.Interceptors;
using QuizMate.Infrastructure.Data.Translators;
using QuizMate.Infrastructure.Email;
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
        public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
        {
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
            services.AddBackgroundJobs(configuration);
            services.AddTracing(configuration);

            services.AddScopedInfrastructureServices();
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
            services.AddSingleton<QuizAiConcurrencyGate>();
            services.AddHttpClient<IQuizAiService, QuizAiService>((serviceProvider, client) =>
                {
                    var settings = serviceProvider.GetRequiredService<IOptions<QuizAiServiceSettings>>().Value;
                    client.BaseAddress = new Uri(settings.BaseUrl);
                    client.Timeout = TimeSpan.FromSeconds(settings.TimeoutSeconds);
                })
                .AddHttpMessageHandler<QuizAiServiceHmacHandler>();

            var emailSettings = configuration.GetSection(EmailSettings.SectionName).Get<EmailSettings>()
                ?? new EmailSettings();
            services.Configure<EmailSettings>(configuration.GetSection(EmailSettings.SectionName));
            services.AddScoped<IEmailSendingService, EmailSendingService>();
            if (string.Equals(emailSettings.Provider, "Resend", StringComparison.OrdinalIgnoreCase))
            {
                services.AddHttpClient<IEmailSender, ResendEmailSender>();
            }
            else
            {
                services.AddScoped<IEmailSender, ConsoleEmailSender>();
            }

            return services;
        }

        private static void AddScopedInfrastructureServices(this IServiceCollection services)
        {
            foreach (var implementation in typeof(DependencyInjection).Assembly.GetTypes())
            {
                var registration = implementation.GetCustomAttribute<ScopedServiceAttribute>(inherit: false);
                if (registration is null)
                {
                    continue;
                }

                if (implementation.IsAbstract || implementation.ContainsGenericParameters ||
                    !registration.ServiceType.IsAssignableFrom(implementation))
                {
                    throw new InvalidOperationException(
                        $"{implementation.FullName} must be a concrete implementation of {registration.ServiceType.FullName}.");
                }

                services.AddScoped(registration.ServiceType, implementation);
            }
        }

        private static IServiceCollection AddPersistence(this IServiceCollection services)
        {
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

        public static IServiceCollection AddRepositories(this IServiceCollection services)
        {
            foreach (var (service, implementation) in FindRepositories(typeof(DependencyInjection).Assembly))
            {
                services.AddScoped(service, implementation);
            }
            return services;
        }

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
