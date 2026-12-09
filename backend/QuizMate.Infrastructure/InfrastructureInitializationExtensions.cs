using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using QuizMate.Infrastructure.Caching;
using QuizMate.Infrastructure.Data;
using QuizMate.Infrastructure.Services;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure;

public static class InfrastructureInitializationExtensions
{
    private const int MinimumSigningKeyBytes = 64;
    private const string DevelopmentSigningKeyMarker = "local-development-only";

    public static async Task InitializeInfrastructureAsync(this IServiceProvider services)
    {
        var imageStorage = services.GetRequiredService<IOptions<ImageStorageSettings>>().Value;
        var s3 = imageStorage.UsesS3 ? services.GetRequiredService<IOptions<S3Settings>>().Value : null;
        ValidateRequiredConfiguration(services, s3);

        // Production applies the CI migrations bundle and sets Database__MigrateOnStartup=false.
        if (services.GetRequiredService<IOptions<DatabaseSettings>>().Value.MigrateOnStartup)
        {
            using var scope = services.CreateScope();
            scope.ServiceProvider.GetRequiredService<ApplicationDbContext>().Database.Migrate();
        }

        // Local MinIO creates a bucket and makes images publicly readable.
        if (s3 is { CreateBucket: true })
        {
            await services.GetRequiredService<S3ImageStorageService>().EnsureBucketAsync();
        }
    }

    private static void ValidateRequiredConfiguration(IServiceProvider services, S3Settings? s3)
    {
        var connection = services.GetRequiredService<IOptions<ConnectionStringsSettings>>().Value;
        var jwt = services.GetRequiredService<IOptions<JwtSettings>>().Value;
        var signingKeyPath = $"{JwtSettings.SectionName}:{nameof(JwtSettings.SigningKey)}";
        var missing = new List<string>();

        Require(ConnectionStringsSettings.SectionName, nameof(connection.DefaultConnection), connection.DefaultConnection);
        Require(JwtSettings.SectionName, nameof(jwt.SigningKey), jwt.SigningKey);
        Require(RedisSettings.SectionName, nameof(RedisSettings.ConnectionString), RedisSettings.ConnectionString);

        if (s3 is not null)
        {
            Require(S3Settings.SectionName, nameof(s3.ServiceUrl), s3.ServiceUrl);
            Require(S3Settings.SectionName, nameof(s3.Bucket), s3.Bucket);
            Require(S3Settings.SectionName, nameof(s3.PublicBaseUrl), s3.PublicBaseUrl);
            Require(S3Settings.SectionName, nameof(s3.AccessKey), s3.AccessKey);
            Require(S3Settings.SectionName, nameof(s3.SecretKey), s3.SecretKey);
        }
        else
        {
            var cloudinary = services.GetRequiredService<IOptions<CloudinarySettings>>().Value;
            Require(CloudinarySettings.SectionName, nameof(cloudinary.ApiKey), cloudinary.ApiKey);
            Require(CloudinarySettings.SectionName, nameof(cloudinary.ApiSecret), cloudinary.ApiSecret);
        }

        if (missing.Count > 0)
        {
            throw new InvalidOperationException(
                $"Missing required configuration: {string.Join(", ", missing)}. " +
                $"Set them as environment variables (use '__' instead of ':'), e.g. {signingKeyPath.Replace(":", "__")}.");
        }

        var signingKey = jwt.SigningKey!;
        // TokenService signs tokens with HMAC-SHA512.
        if (Encoding.UTF8.GetByteCount(signingKey) < MinimumSigningKeyBytes)
        {
            throw new InvalidOperationException($"{signingKeyPath} must be at least {MinimumSigningKeyBytes} bytes long.");
        }

        if (!services.GetRequiredService<IHostEnvironment>().IsDevelopment() &&
            signingKey.Contains(DevelopmentSigningKeyMarker, StringComparison.Ordinal))
        {
            throw new InvalidOperationException($"The local development {signingKeyPath} must not be used outside Development.");
        }

        void Require(string section, string property, string? value)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                missing.Add($"{section}:{property}");
            }
        }
    }
}
