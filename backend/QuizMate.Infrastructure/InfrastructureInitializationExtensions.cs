using Microsoft.EntityFrameworkCore;
using QuizMate.Infrastructure.Data;
using QuizMate.Infrastructure.Services;

namespace QuizMate.Infrastructure;

public static class InfrastructureInitializationExtensions
{
    public static async Task InitializeInfrastructureAsync(
        this IServiceProvider services, IConfiguration configuration)
    {
        // Production applies the CI migrations bundle and sets Database__MigrateOnStartup=false.
        if (configuration.GetValue("Database:MigrateOnStartup", true))
        {
            using var scope = services.CreateScope();
            scope.ServiceProvider.GetRequiredService<ApplicationDbContext>().Database.Migrate();
        }

        // Local MinIO creates a bucket and makes images publicly readable.
        if (DependencyInjection.UsesS3ImageStorage(configuration) &&
            configuration.GetValue<bool>("S3:CreateBucket"))
        {
            await services.GetRequiredService<S3ImageStorageService>().EnsureBucketAsync();
        }
    }
}
