using System.Threading.Channels;
using Microsoft.Extensions.Hosting;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Account.Jobs;

namespace QuizMate.Infrastructure.Hangfire
{
    internal sealed class AvatarCleanupQueue : IAvatarCleanupQueue
    {
        private readonly IBackgroundJobManager _backgroundJobManager;

        public AvatarCleanupQueue(IBackgroundJobManager backgroundJobManager)
        {
            _backgroundJobManager = backgroundJobManager;
        }

        public void Enqueue(string publicId) =>
            _backgroundJobManager.Enqueue<OnDeleteAvatarImageJob>(job => job.ExecuteAsync(publicId, CancellationToken.None));
    }

    // Hosts without Hangfire still retire files off the request thread.
    internal sealed class LocalAvatarCleanupQueue : BackgroundService, IAvatarCleanupQueue
    {
        private readonly Channel<string> _pending = Channel.CreateBounded<string>(256);
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<LocalAvatarCleanupQueue> _logger;

        public LocalAvatarCleanupQueue(IServiceScopeFactory scopeFactory, ILogger<LocalAvatarCleanupQueue> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        public void Enqueue(string publicId)
        {
            if (!_pending.Writer.TryWrite(publicId))
            {
                _logger.LogWarning("Avatar cleanup queue is full");
            }
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            await foreach (var publicId in _pending.Reader.ReadAllAsync(stoppingToken))
            {
                try
                {
                    await using var scope = _scopeFactory.CreateAsyncScope();
                    var job = scope.ServiceProvider.GetRequiredService<OnDeleteAvatarImageJob>();
                    await job.ExecuteAsync(publicId, stoppingToken);
                }
                catch (Exception exception) when (!stoppingToken.IsCancellationRequested)
                {
                    _logger.LogWarning(exception, "Local avatar cleanup failed");
                }
            }
        }
    }
}
