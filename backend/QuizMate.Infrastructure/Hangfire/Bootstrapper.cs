using System.Reflection;
using Hangfire;
using Hangfire.Common;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Analytics.Jobs;
using QuizMate.Infrastructure.Settings;
using ApplicationDependencyInjection = QuizMate.Application.DependencyInjection;

namespace QuizMate.Infrastructure.Hangfire
{
    internal sealed class Bootstrapper : IHostedService
    {
        private readonly IRecurringJobManager _recurringJobManager;
        private readonly IBackgroundJobClient _client;
        private readonly BackgroundJobSettings _settings;

        public Bootstrapper(IRecurringJobManager recurringJobManager
            , IBackgroundJobClient client
            , IOptions<BackgroundJobSettings> settings)
        {
            _recurringJobManager = recurringJobManager;
            _client = client;
            _settings = settings.Value;
        }

        public Task StartAsync(CancellationToken cancellationToken)
        {
            RegisterRecurringJobs(ApplicationDependencyInjection.FindJobs(typeof(BaseJob).Assembly), cancellationToken);
            // The session job atomically claims only completed, unprocessed sessions.
            foreach (var id in _settings.ReplaySessionIds.Where(id => id > 0).Distinct())
            {
                cancellationToken.ThrowIfCancellationRequested();
                _client.Enqueue<UpdateStudentAnalyticsFromSessionJob>(job => job.ExecuteAsync(id, CancellationToken.None));
            }
            return Task.CompletedTask;
        }

        internal void RegisterRecurringJobs(IEnumerable<Type> jobTypes, CancellationToken cancellationToken)
        {
            var registrations = new Dictionary<string, (Job Job, string Cron)>(StringComparer.OrdinalIgnoreCase);

            foreach (var jobType in jobTypes)
            {
                cancellationToken.ThrowIfCancellationRequested();
                var schedule = jobType.GetCustomAttribute<RecurringJobAttribute>(inherit: false);
                if (schedule is null)
                {
                    continue;
                }

                if (string.IsNullOrWhiteSpace(schedule.Id) || string.IsNullOrWhiteSpace(schedule.Cron))
                {
                    throw new InvalidOperationException($"Recurring job '{jobType.FullName}' must declare an ID and a schedule.");
                }

                var method = jobType.GetMethod("ExecuteAsync"
                    , BindingFlags.Public | BindingFlags.Instance
                    , binder: null
                    , types: [typeof(CancellationToken)]
                    , modifiers: null);
                if (method is null || method.IsGenericMethod || method.ReturnType != typeof(Task))
                {
                    throw new InvalidOperationException(
                        $"Recurring job '{schedule.Id}' ({jobType.FullName}) must declare public Task ExecuteAsync(CancellationToken).");
                }

                var job = new Job(jobType, method, new object[] { CancellationToken.None });
                if (!registrations.TryAdd(schedule.Id, (job, schedule.Cron)))
                {
                    throw new InvalidOperationException(
                        $"Recurring job ID '{schedule.Id}' is shared by '{registrations[schedule.Id].Job.Type.FullName}' and '{jobType.FullName}'.");
                }
            }

            foreach (var (id, (job, cron)) in registrations)
            {
                cancellationToken.ThrowIfCancellationRequested();
                try
                {
                    _recurringJobManager.AddOrUpdate(id, job, cron, new RecurringJobOptions { TimeZone = TimeZoneInfo.Utc });
                }
                catch (Exception exception) when (exception is not OperationCanceledException)
                {
                    throw new InvalidOperationException($"Failed to register recurring job '{id}' ({job.Type.FullName}).", exception);
                }
            }
        }

        public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
    }
}
