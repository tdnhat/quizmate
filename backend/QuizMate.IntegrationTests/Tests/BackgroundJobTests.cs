using Hangfire;
using Hangfire.States;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Domain.Common;
using QuizMate.Infrastructure.Data;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class BackgroundJobTests
{
    private readonly QuizMateApiFactory _api;

    public BackgroundJobTests(QuizMateApiFactory api)
    {
        _api = api;
    }

    [Fact]
    public async Task Enqueue_OutsideTransaction_ExecutesJobInWorkerScope()
    {
        var completion = NewCompletion();
        await using var host = CreateHost(completion);
        await using var scope = host.Services.CreateAsyncScope();
        var manager = scope.ServiceProvider.GetRequiredService<IBackgroundJobManager>();
        var producerContext = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var arguments = new ProbeArguments(42);

        var jobId = manager.Enqueue<ProbeJob>(_ => _.ExecuteAsync(arguments, CancellationToken.None));
        var execution = await completion.Task.WaitAsync(TimeSpan.FromSeconds(30));

        Assert.False(string.IsNullOrWhiteSpace(jobId));
        Assert.Equal(arguments, execution.Arguments);
        Assert.NotEqual(producerContext.ContextId.InstanceId, execution.DbContextId);
        Assert.True(execution.HasWorkerCancellationToken);
    }

    [Fact]
    public async Task Enqueue_InsideTransaction_WaitsForCommit()
    {
        var completion = NewCompletion();
        await using var host = CreateHost(completion);
        await using var scope = host.Services.CreateAsyncScope();
        var manager = scope.ServiceProvider.GetRequiredService<IBackgroundJobManager>();
        var unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
        var storage = host.Services.GetRequiredService<JobStorage>();
        var arguments = new ProbeArguments(7);

        var jobId = await unitOfWork.ExecuteTransactionAsync(_ =>
        {
            var id = manager.Enqueue<ProbeJob>(job => job.ExecuteAsync(arguments, CancellationToken.None));
            Assert.Equal(ScheduledState.StateName, GetStateName(storage, id));
            return Task.FromResult(id);
        });

        var execution = await completion.Task.WaitAsync(TimeSpan.FromSeconds(30));
        Assert.Equal(arguments, execution.Arguments);
        Assert.NotEqual(ScheduledState.StateName, GetStateName(storage, jobId));
    }

    [Fact]
    public async Task Enqueue_InsideRolledBackTransaction_DeletesJob()
    {
        await using var host = CreateHost(NewCompletion());
        await using var scope = host.Services.CreateAsyncScope();
        var manager = scope.ServiceProvider.GetRequiredService<IBackgroundJobManager>();
        var unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
        var storage = host.Services.GetRequiredService<JobStorage>();
        string? jobId = null;

        await Assert.ThrowsAsync<InvalidOperationException>(() => unitOfWork.ExecuteTransactionAsync(_ =>
        {
            jobId = manager.Enqueue<ProbeJob>(job => job.ExecuteAsync(new ProbeArguments(1), CancellationToken.None));
            throw new InvalidOperationException("Roll back the transaction.");
        }));

        Assert.NotNull(jobId);
        Assert.Equal(DeletedState.StateName, GetStateName(storage, jobId));
    }

    private WebApplicationFactory<Program> CreateHost(TaskCompletionSource<JobExecution> completion) =>
        _api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("BackgroundJobs:Enabled", "true");
            builder.UseSetting("BackgroundJobs:WorkerCount", "1");
            builder.UseSetting("Database:MigrateOnStartup", "false");
            builder.ConfigureTestServices(services => services.AddSingleton(completion));
        });

    private static TaskCompletionSource<JobExecution> NewCompletion() =>
        new(TaskCreationOptions.RunContinuationsAsynchronously);

    private static string? GetStateName(JobStorage storage, string jobId)
    {
        using var connection = storage.GetConnection();
        return connection.GetStateData(jobId)?.Name;
    }

    public sealed record ProbeArguments(int QuizId);

    public sealed record JobExecution(ProbeArguments Arguments, Guid DbContextId, bool HasWorkerCancellationToken);

    public sealed class ProbeJob : BaseJob
    {
        private readonly ApplicationDbContext _dbContext;
        private readonly TaskCompletionSource<JobExecution> _completion;

        public ProbeJob(ApplicationDbContext dbContext
            , TaskCompletionSource<JobExecution> completion
            , IServiceScopeFactory serviceScopeFactory) : base(serviceScopeFactory)
        {
            _dbContext = dbContext;
            _completion = completion;
        }

        public Task ExecuteAsync(ProbeArguments arguments, CancellationToken cancellationToken)
        {
            _completion.TrySetResult(new JobExecution(arguments, _dbContext.ContextId.InstanceId, cancellationToken.CanBeCanceled));
            return Task.CompletedTask;
        }
    }
}
