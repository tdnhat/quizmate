using Microsoft.Extensions.Options;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.AiChat;

/// <summary>Caps how many AI chat calls this instance has in flight.</summary>
public sealed class AiChatConcurrencyGate : IDisposable
{
    private readonly SemaphoreSlim _slots;

    public AiChatConcurrencyGate(IOptions<AiChatSettings> aiChatOptions)
    {
        var limit = Math.Max(1, aiChatOptions.Value.MaxConcurrentRequests);
        _slots = new SemaphoreSlim(limit, limit);
    }

    public Task<bool> WaitAsync(TimeSpan timeout, CancellationToken cancellationToken) =>
        _slots.WaitAsync(timeout, cancellationToken);

    public void Release() => _slots.Release();

    public void Dispose() => _slots.Dispose();
}
