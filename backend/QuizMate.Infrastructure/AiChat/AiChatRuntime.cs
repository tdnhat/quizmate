using System.Runtime.CompilerServices;
using Microsoft.Extensions.AI;
using Microsoft.Extensions.Options;
using QuizMate.Application.AiChat;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.AiChat;

public sealed class AiChatRuntime : IAiChatRuntime, IDisposable
{
    private readonly AiChatSettings _aiChatSettings;
    private readonly AiChatConcurrencyGate _aiChatConcurrencyGate;
    private readonly ILogger<AiChatRuntime> _logger;
    private readonly IChatClient? _primaryClient;
    private readonly string _primaryProvider;
    private readonly IChatClient? _fallbackClient;
    private readonly string _fallbackProvider;

    public AiChatRuntime(
        IOptions<AiChatSettings> aiChatOptions,
        AiChatClientFactory aiChatClientFactory,
        AiChatConcurrencyGate aiChatConcurrencyGate,
        ILogger<AiChatRuntime> logger)
    {
        _aiChatSettings = aiChatOptions.Value;
        _aiChatConcurrencyGate = aiChatConcurrencyGate;
        _logger = logger;

        (_primaryProvider, _primaryClient) = aiChatClientFactory.Create(
            _aiChatSettings.Provider,
            _aiChatSettings.BaseUrl,
            _aiChatSettings.ApiKey,
            _aiChatSettings.Model);

        (_fallbackProvider, _fallbackClient) = aiChatClientFactory.Create(
            _aiChatSettings.FallbackProvider,
            _aiChatSettings.FallbackBaseUrl,
            _aiChatSettings.FallbackApiKey,
            _aiChatSettings.FallbackModel);
    }

    public bool IsEnabled => _primaryClient is not null || _fallbackClient is not null;

    public string ActiveProvider =>
        _primaryClient is not null ? _primaryProvider
        : _fallbackClient is not null ? _fallbackProvider
        : AiChatSettings.ProviderDisabled;

    public int MaxHistoryMessages => Math.Max(2, _aiChatSettings.MaxHistoryMessages);

    public int MaxReaskAttempts => Math.Clamp(_aiChatSettings.MaxReaskAttempts, 0, 3);

    public async IAsyncEnumerable<AiChatStreamChunk> StreamCompletionAsync(
        IReadOnlyList<AiChatTurn> messages,
        AiChatCompletionOptions? options = null,
        [EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        EnsureEnabled();

        var timeout = TimeSpan.FromSeconds(Math.Max(1, _aiChatSettings.TimeoutSeconds));
        using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeoutCts.CancelAfter(timeout);

        await AcquireSlotAsync(timeout, timeoutCts.Token, cancellationToken);
        try
        {
            var chatMessages = ToChatMessages(messages);
            var chatOptions = ToChatOptions(options);

            var clients = GetClientChain();
            for (var index = 0; index < clients.Count; index++)
            {
                var (providerName, client) = clients[index];
                var hasFallback = index + 1 < clients.Count;
                var yieldedAny = false;
                int? lastInputTokens = null;
                int? lastOutputTokens = null;

                IAsyncEnumerator<ChatResponseUpdate>? enumerator = null;
                Exception? streamFailure = null;
                try
                {
                    enumerator = client
                        .GetStreamingResponseAsync(chatMessages, chatOptions, timeoutCts.Token)
                        .GetAsyncEnumerator(timeoutCts.Token);

                    while (true)
                    {
                        bool moved;
                        try
                        {
                            moved = await enumerator.MoveNextAsync();
                        }
                        catch (Exception exception)
                        {
                            streamFailure = exception;
                            break;
                        }

                        if (!moved)
                        {
                            break;
                        }

                        var update = enumerator.Current;
                        var usage = update.Contents.OfType<UsageContent>().FirstOrDefault()?.Details;
                        if (usage is not null)
                        {
                            lastInputTokens = ToInt(usage.InputTokenCount);
                            lastOutputTokens = ToInt(usage.OutputTokenCount);
                        }

                        if (!string.IsNullOrEmpty(update.Text))
                        {
                            yieldedAny = true;
                            yield return new AiChatStreamChunk(update.Text);
                        }
                    }
                }
                finally
                {
                    if (enumerator is not null)
                    {
                        await enumerator.DisposeAsync();
                    }
                }

                if (streamFailure is null)
                {
                    yield return new AiChatStreamChunk(string.Empty, IsFinal: true, lastInputTokens, lastOutputTokens);
                    yield break;
                }

                if (streamFailure is OperationCanceledException)
                {
                    if (cancellationToken.IsCancellationRequested)
                    {
                        throw streamFailure;
                    }

                    throw new AiChatProviderException(timedOut: true, innerException: streamFailure);
                }

                if (!yieldedAny && hasFallback)
                {
                    _logger.LogWarning(streamFailure,
                        "AI chat provider {Provider} failed before streaming output; trying fallback provider.",
                        providerName);
                    continue;
                }

                _logger.LogWarning(streamFailure,
                    "AI chat provider {Provider} failed during streaming (yieldedAny={YieldedAny}).",
                    providerName,
                    yieldedAny);
                throw new AiChatProviderException(timedOut: false, innerException: streamFailure);
            }
        }
        finally
        {
            _aiChatConcurrencyGate.Release();
        }
    }

    public async Task<AiChatStructuredResult<T>> GenerateStructuredAsync<T>(
        IReadOnlyList<AiChatTurn> messages,
        AiChatCompletionOptions? options = null,
        CancellationToken cancellationToken = default)
    {
        EnsureEnabled();

        var timeout = TimeSpan.FromSeconds(Math.Max(1, _aiChatSettings.TimeoutSeconds));
        using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeoutCts.CancelAfter(timeout);

        await AcquireSlotAsync(timeout, timeoutCts.Token, cancellationToken);
        try
        {
            var chatMessages = ToChatMessages(messages);
            var chatOptions = ToChatOptions(options);
            var clients = GetClientChain();

            for (var index = 0; index < clients.Count; index++)
            {
                var (providerName, client) = clients[index];
                var hasFallback = index + 1 < clients.Count;
                try
                {
                    var response = await client.GetResponseAsync<T>(
                        chatMessages,
                        chatOptions,
                        useJsonSchemaResponseFormat: _aiChatSettings.UseJsonSchemaResponseFormat,
                        cancellationToken: timeoutCts.Token);

                    return new AiChatStructuredResult<T>(
                        response.Result,
                        ToInt(response.Usage?.InputTokenCount),
                        ToInt(response.Usage?.OutputTokenCount));
                }
                catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
                {
                    throw;
                }
                catch (OperationCanceledException exception)
                {
                    throw new AiChatProviderException(timedOut: true, innerException: exception);
                }
                catch (Exception exception) when (hasFallback)
                {
                    _logger.LogWarning(exception,
                        "AI chat provider {Provider} failed structured generation; trying fallback provider.",
                        providerName);
                }
                catch (Exception exception)
                {
                    _logger.LogWarning(exception,
                        "AI chat provider {Provider} failed structured generation.",
                        providerName);
                    throw new AiChatProviderException(timedOut: false, innerException: exception);
                }
            }

            throw new AiChatProviderException(timedOut: false);
        }
        finally
        {
            _aiChatConcurrencyGate.Release();
        }
    }

    public void Dispose()
    {
        _primaryClient?.Dispose();
        if (!ReferenceEquals(_fallbackClient, _primaryClient))
        {
            _fallbackClient?.Dispose();
        }
    }

    private void EnsureEnabled()
    {
        if (!IsEnabled)
        {
            throw new AiChatUnavailableException();
        }
    }

    private async Task AcquireSlotAsync(
        TimeSpan timeout,
        CancellationToken linkedToken,
        CancellationToken callerToken)
    {
        try
        {
            if (!await _aiChatConcurrencyGate.WaitAsync(timeout, linkedToken))
            {
                _logger.LogWarning("AI chat request waited {WaitSeconds}s for a free slot.", timeout.TotalSeconds);
                throw new AiChatProviderException(timedOut: true);
            }
        }
        catch (OperationCanceledException) when (callerToken.IsCancellationRequested)
        {
            throw;
        }
        catch (OperationCanceledException exception)
        {
            _logger.LogWarning("AI chat request timed out waiting for a free slot.");
            throw new AiChatProviderException(timedOut: true, innerException: exception);
        }
    }

    private List<(string ProviderName, IChatClient Client)> GetClientChain()
    {
        var chain = new List<(string, IChatClient)>(2);
        if (_primaryClient is not null)
        {
            chain.Add((_primaryProvider, _primaryClient));
        }

        if (_fallbackClient is not null)
        {
            chain.Add((_fallbackProvider, _fallbackClient));
        }

        return chain;
    }

    private static List<ChatMessage> ToChatMessages(IReadOnlyList<AiChatTurn> messages) =>
        messages.Select(turn => new ChatMessage(turn.Role switch
        {
            AiChatTurnRole.System => ChatRole.System,
            AiChatTurnRole.Assistant => ChatRole.Assistant,
            _ => ChatRole.User,
        }, turn.Content)).ToList();

    private static ChatOptions? ToChatOptions(AiChatCompletionOptions? options) =>
        options is null
            ? null
            : new ChatOptions
            {
                Temperature = options.Temperature,
                MaxOutputTokens = options.MaxOutputTokens,
            };

    private static int? ToInt(long? value) =>
        value is null ? null : (int)Math.Clamp(value.Value, int.MinValue, int.MaxValue);
}
