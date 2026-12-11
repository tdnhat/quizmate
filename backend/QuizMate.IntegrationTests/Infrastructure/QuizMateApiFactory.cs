using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using QuizMate.Application.Abstractions.Email;
using QuizMate.Application.Interfaces;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Enums;
using QuizMate.Infrastructure.Data;
using Testcontainers.PostgreSql;
using Testcontainers.Redis;

namespace QuizMate.IntegrationTests.Infrastructure;

/// <summary>
/// Runs the real API (all middleware, EF Core, Identity, SignalR) against throwaway PostgreSQL and Redis containers.
/// Only outbound systems are faked: image storage and the AI quiz service.
/// </summary>
public sealed class QuizMateApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    // Not the docker-compose dev key; at least 64 bytes for HMAC-SHA512.
    private const string JwtSigningKey =
        "quizmate-integration-tests-signing-key-0123456789-0123456789-0123456789";

    private readonly PostgreSqlContainer _database = new PostgreSqlBuilder()
        .WithImage("postgres:16-alpine")
        .Build();

    private readonly RedisContainer _redis = new RedisBuilder()
        .WithImage("redis:7-alpine")
        .Build();

    public FakeImageStorage Images { get; } = new();
    public FakeEmailSender Emails { get; } = new();

    public async Task InitializeAsync()
    {
        await Task.WhenAll(_database.StartAsync(), _redis.StartAsync());
        // Starts the host now: applies migrations and seed data once for the whole collection.
        _ = Server;
        await SeedCurriculumAsync();
    }

    /// <summary>
    /// Migrations seed only curricula, so the collection adds one grade, subject and official topic
    /// for the quizzes the tests create.
    /// </summary>
    private async Task SeedCurriculumAsync()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

        var grade = Grade.Create(TestApi.SeededCurriculumId, EducationStage.UpperSecondary, "TEST-10", "Test Grade 10");
        db.Grades.Add(grade);
        await db.SaveChangesAsync();

        var subject = Subject.Create(grade.Id, TestApi.SeededSubjectName, "Integration test subject");
        db.Subjects.Add(subject);
        await db.SaveChangesAsync();

        var topic = Topic.CreateOfficial(subject.Id, "Test Topic");
        db.Topics.Add(topic);
        await db.SaveChangesAsync();

        TestApi.SeededGradeId = grade.Id;
        TestApi.SeededSubjectId = subject.Id;
        TestApi.SeededSubjectSlug = subject.Slug;
        TestApi.SeededTopicId = topic.Id;
    }

    public new async Task DisposeAsync()
    {
        await base.DisposeAsync();
        await _database.DisposeAsync();
        await _redis.DisposeAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // Production-like pipeline (no Swagger, exception handler on) without production config.
        builder.UseEnvironment("Testing");
        builder.UseSetting("QUIZMATE_REVISION", "integration-test");

        // UseSetting values are visible to Program.cs before the app is built (required-config checks).
        builder.UseSetting("ConnectionStrings:DefaultConnection", _database.GetConnectionString());
        builder.UseSetting("Database:MigrateOnStartup", "true");
        builder.UseSetting("RedisSettings:InstanceName", "quizmate-integration:");
        builder.UseSetting("RedisSettings:ConnectionString", _redis.GetConnectionString());
        builder.UseSetting("JWT:SigningKey", JwtSigningKey);
        builder.UseSetting("Cloudinary:ApiKey", "not-used");
        builder.UseSetting("Cloudinary:ApiSecret", "not-used");
        builder.UseSetting("Logging:LogLevel:Default", "Warning");
        builder.UseSetting("Logging:LogLevel:Microsoft.EntityFrameworkCore", "Warning");

        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IImageStorage>();
            services.AddSingleton<IImageStorage>(Images);

            services.RemoveAll<IEmailSender>();
            services.AddSingleton<IEmailSender>(Emails);

            services.RemoveAll<IQuizAiService>();
            services.AddSingleton<IQuizAiService, FakeQuizAiService>();
        });
    }
}

[CollectionDefinition(Name)]
public sealed class ApiCollection : ICollectionFixture<QuizMateApiFactory>
{
    public const string Name = "QuizMate API";
}
