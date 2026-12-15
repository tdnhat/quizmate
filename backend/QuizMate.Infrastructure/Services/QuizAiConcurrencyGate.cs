using Microsoft.Extensions.Options;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.Services
{
    /// <summary>Caps how many AI generation calls this instance has in flight, so a burst cannot run up the bill.</summary>
    public sealed class QuizAiConcurrencyGate : IDisposable
    {
        private readonly SemaphoreSlim _slots;

        public QuizAiConcurrencyGate(IOptions<QuizAiServiceSettings> quizAiServiceOptions)
        {
            var limit = Math.Max(1, quizAiServiceOptions.Value.MaxConcurrentRequests);
            _slots = new SemaphoreSlim(limit, limit);
        }

        public Task<bool> WaitAsync(TimeSpan timeout, CancellationToken cancellationToken) =>
            _slots.WaitAsync(timeout, cancellationToken);

        public void Release() => _slots.Release();

        public void Dispose() => _slots.Dispose();
    }
}
