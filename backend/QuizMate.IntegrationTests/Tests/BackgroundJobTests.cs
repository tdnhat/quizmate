using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using QuizMate.Application.Abstractions.BackgroundJobs;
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
    public async Task Enqueue_AfterCommit_ExecutesPersistedJobInWorkerScope()
    {
        var completion = new TaskCompletionSource<JobExecution>(TaskCreationOptions.RunContinuationsAsynchronously);
        await using var host = _api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("BackgroundJobs:Enabled", "true");
            builder.UseSetting("BackgroundJobs:WorkerCount", "1");
            builder.UseSetting("Database:MigrateOnStartup", "false");
            builder.ConfigureTestServices(services => services.AddSingleton(completion));
        });

        await using var scope = host.Services.CreateAsyncScope();
        var scheduler = scope.ServiceProvider.GetRequiredService<IBackgroundJobScheduler>();
        var unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
        var producerContext = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var arguments = new ProbeArguments(42);

        await unitOfWork.ExecuteTransactionAsync(_ =>
        {
            Assert.Throws<InvalidOperationException>(() =>
            {
                scheduler.Enqueue<ProbeJob, ProbeArguments>(arguments);
            });
            return Task.CompletedTask;
        });

        Assert.False(string.IsNullOrWhiteSpace(scheduler.Enqueue<ProbeJob, ProbeArguments>(arguments)));
        var execution = await completion.Task.WaitAsync(TimeSpan.FromSeconds(30));

        Assert.Equal(arguments, execution.Arguments);
        Assert.NotEqual(producerContext.ContextId.InstanceId, execution.DbContextId);
        Assert.True(execution.HasWorkerCancellationToken);
    }

    public sealed record ProbeArguments(int QuizId);

    public sealed record JobExecution(ProbeArguments Arguments, Guid DbContextId, bool HasWorkerCancellationToken);

    public sealed class ProbeJob : BackgroundJob<ProbeArguments>
    {
        private readonly ApplicationDbContext _dbContext;
        private readonly TaskCompletionSource<JobExecution> _completion;

        public ProbeJob(ApplicationDbContext dbContext, TaskCompletionSource<JobExecution> completion)
        {
            _dbContext = dbContext;
            _completion = completion;
        }

        protected override Task ExecuteCoreAsync(ProbeArguments arguments, CancellationToken cancellationToken)
        {
            _completion.TrySetResult(new JobExecution(arguments, _dbContext.ContextId.InstanceId, cancellationToken.CanBeCanceled));
            return Task.CompletedTask;
        }
    }
}
