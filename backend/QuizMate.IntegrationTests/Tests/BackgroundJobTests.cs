using Hangfire;
using Hangfire.States;
using Hangfire.Storage;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Analytics.Jobs;
using QuizMate.Application.Leaderboards.Jobs;
using QuizMate.Application.QuizSessions.Jobs;
using QuizMate.Application.QuizSessions.Policies;
using QuizMate.Domain.Common;
using QuizMate.Infrastructure.Data;
using QuizMate.Infrastructure.Hangfire;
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

    [Fact]
    public async Task Schedule_OutsideTransaction_DelaysJob_InsideTransactionThrows()
    {
        await using var host = CreateHost(NewCompletion(), workerEnabled: false);
        await using var scope = host.Services.CreateAsyncScope();
        var manager = scope.ServiceProvider.GetRequiredService<IBackgroundJobManager>();
        var unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
        var storage = host.Services.GetRequiredService<JobStorage>();

        var jobId = manager.Schedule<ProbeJob>(job => job.ExecuteAsync(new ProbeArguments(3), CancellationToken.None)
            , TimeSpan.FromMinutes(5));
        Assert.Equal(ScheduledState.StateName, GetStateName(storage, jobId));

        // Deferred jobs are released as enqueued after commit, which would lose the delay.
        await Assert.ThrowsAsync<InvalidOperationException>(() => unitOfWork.ExecuteTransactionAsync(_ =>
            Task.FromResult(manager.Schedule<ProbeJob>(job => job.ExecuteAsync(new ProbeArguments(4), CancellationToken.None)
                , TimeSpan.FromSeconds(1)))));
    }

    [Fact]
    public async Task Startup_RegistersRecurringJobsWithExistingHangfireContracts()
    {
        await using var firstHost = CreateHost(NewCompletion(), workerEnabled: false);
        AssertRecurringJobs(firstHost.Services.GetRequiredService<JobStorage>());

        await using var restartedHost = CreateHost(NewCompletion(), workerEnabled: false);
        AssertRecurringJobs(restartedHost.Services.GetRequiredService<JobStorage>());
    }

    [Fact]
    public async Task Startup_QueuesOnlyDistinctPositiveSessionIdsForReplay()
    {
        await using var host = CreateHost(NewCompletion(), workerEnabled: false);
        var storage = host.Services.GetRequiredService<JobStorage>();
        var settings = Microsoft.Extensions.Options.Options.Create(
            new QuizMate.Infrastructure.Settings.BackgroundJobSettings { ReplaySessionIds = [0, -1, 987654321, 987654321] });
        var bootstrapper = ActivatorUtilities.CreateInstance<Bootstrapper>(host.Services, settings);
        await bootstrapper.StartAsync(CancellationToken.None);

        var jobs = storage.GetMonitoringApi().EnqueuedJobs("default", 0, 100);
        var replay = Assert.Single(jobs.Where(entry => entry.Value.Job?.Type == typeof(UpdateStudentAnalyticsFromSessionJob))
            .Select(entry => entry.Value.Job.Args[0]));
        Assert.Equal(987654321, Assert.IsType<int>(replay));
    }

    [Fact]
    public async Task Registration_DiscoversAttributedJobAndRejectsDuplicateIdsBeforeWriting()
    {
        await using var host = CreateHost(NewCompletion(), workerEnabled: false);
        var manager = host.Services.GetRequiredService<IRecurringJobManager>();
        var bootstrapper = ActivatorUtilities.CreateInstance<Bootstrapper>(host.Services);
        using var connection = host.Services.GetRequiredService<JobStorage>().GetConnection();

        var exception = Assert.Throws<InvalidOperationException>(() => bootstrapper.RegisterRecurringJobs(
            [typeof(RecurringProbeJob), typeof(DuplicateRecurringProbeJob)], CancellationToken.None));
        Assert.Contains("RecurringProbeJob", exception.Message);
        Assert.DoesNotContain(connection.GetRecurringJobs(), job => job.Id == "RecurringProbeJob");

        try
        {
            bootstrapper.RegisterRecurringJobs([typeof(RecurringProbeJob), typeof(ProbeJob)], CancellationToken.None);
            var schedules = connection.GetRecurringJobs();
            var schedule = Assert.Single(schedules, job => job.Id == "RecurringProbeJob");
            Assert.Equal(typeof(RecurringProbeJob), schedule.Job.Type);
            Assert.DoesNotContain(schedules, job => job.Id == nameof(ProbeJob));
        }
        finally
        {
            manager.RemoveIfExists("RecurringProbeJob");
        }
    }

    private static void AssertRecurringJobs(JobStorage storage)
    {
        using var connection = storage.GetConnection();
        var schedules = connection.GetRecurringJobs();

        Assert.Equal(3, schedules.Count);
        AssertSchedule<CleanAbandonedQuizSessionsJob>("CleanAbandonedQuizSessionsJob", $"*/{QuizSessionLifetime.CleanupIntervalMinutes} * * * *");
        AssertSchedule<RebuildQuizLeaderboardsJob>("RebuildQuizLeaderboardsJob", Cron.Hourly());
        AssertSchedule<GenerateParentWeeklyDigestsJob>("GenerateParentWeeklyDigestsJob", Cron.Weekly(DayOfWeek.Monday, 1));

        void AssertSchedule<TJob>(string id, string cron) where TJob : BaseJob
        {
            var schedule = Assert.Single(schedules, job => job.Id == id);
            Assert.Equal(cron, schedule.Cron);
            Assert.Equal(TimeZoneInfo.Utc.Id, schedule.TimeZoneId);
            Assert.Equal(typeof(TJob), schedule.Job.Type);
            Assert.Equal("ExecuteAsync", schedule.Job.Method.Name);
            Assert.Equal(typeof(CancellationToken), Assert.Single(schedule.Job.Method.GetParameters()).ParameterType);
        }
    }

    private WebApplicationFactory<Program> CreateHost(TaskCompletionSource<JobExecution> completion, bool workerEnabled = true) =>
        _api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("BackgroundJobs:Enabled", "true");
            builder.UseSetting("BackgroundJobs:WorkerEnabled", workerEnabled ? "true" : "false");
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

    [RecurringJobAttribute("RecurringProbeJob", "0 0 * * *")]
    public sealed class RecurringProbeJob : BaseJob
    {
        public Task ExecuteAsync(CancellationToken cancellationToken) => Task.CompletedTask;
    }

    [RecurringJobAttribute("RecurringProbeJob", "0 1 * * *")]
    public sealed class DuplicateRecurringProbeJob : BaseJob
    {
        public Task ExecuteAsync(CancellationToken cancellationToken) => Task.CompletedTask;
    }

    public sealed class ProbeJob : BaseJob
    {
        private readonly ApplicationDbContext _dbContext;
        private readonly TaskCompletionSource<JobExecution> _completion;

        public ProbeJob(ApplicationDbContext dbContext
            , TaskCompletionSource<JobExecution> completion)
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
