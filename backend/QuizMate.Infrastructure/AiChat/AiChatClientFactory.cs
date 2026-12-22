using System.ClientModel;
using Microsoft.Extensions.AI;
using OllamaSharp;
using OpenAI;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.AiChat;

public sealed class AiChatClientFactory
{
    public const string TelemetrySourceName = "QuizMate.AiChat";

    private readonly ILoggerFactory _loggerFactory;
    private readonly ILogger<AiChatClientFactory> _logger;

    public AiChatClientFactory(ILoggerFactory loggerFactory, ILogger<AiChatClientFactory> logger)
    {
        _loggerFactory = loggerFactory;
        _logger = logger;
    }

    public (string ProviderName, IChatClient? Client) Create(
        string? provider,
        string? baseUrl,
        string? apiKey,
        string? model)
    {
        if (string.IsNullOrWhiteSpace(provider)
            || string.Equals(provider, AiChatSettings.ProviderDisabled, StringComparison.OrdinalIgnoreCase))
        {
            return (AiChatSettings.ProviderDisabled, null);
        }

        IChatClient innerClient;
        string normalizedProvider;

        if (string.Equals(provider, AiChatSettings.ProviderMock, StringComparison.OrdinalIgnoreCase))
        {
            normalizedProvider = AiChatSettings.ProviderMock;
            innerClient = new MockChatClient(model);
        }
        else if (string.Equals(provider, AiChatSettings.ProviderOllama, StringComparison.OrdinalIgnoreCase))
        {
            normalizedProvider = AiChatSettings.ProviderOllama;
            var endpoint = string.IsNullOrWhiteSpace(baseUrl) ? "http://localhost:11434" : baseUrl;
            if (!Uri.TryCreate(endpoint, UriKind.Absolute, out var ollamaUri))
            {
                _logger.LogWarning("Invalid Ollama BaseUrl '{BaseUrl}'; AI chat provider disabled.", baseUrl);
                return (AiChatSettings.ProviderDisabled, null);
            }

            innerClient = new OllamaApiClient(ollamaUri, model ?? string.Empty);
        }
        else if (string.Equals(provider, AiChatSettings.ProviderOpenAiCompatible, StringComparison.OrdinalIgnoreCase))
        {
            normalizedProvider = AiChatSettings.ProviderOpenAiCompatible;
            if (string.IsNullOrWhiteSpace(model))
            {
                _logger.LogWarning("OpenAiCompatible provider requires AiChat:Model; AI chat provider disabled.");
                return (AiChatSettings.ProviderDisabled, null);
            }

            var clientOptions = new OpenAIClientOptions();
            if (!string.IsNullOrWhiteSpace(baseUrl))
            {
                if (!Uri.TryCreate(baseUrl, UriKind.Absolute, out var endpointUri))
                {
                    _logger.LogWarning("Invalid OpenAiCompatible BaseUrl '{BaseUrl}'; AI chat provider disabled.", baseUrl);
                    return (AiChatSettings.ProviderDisabled, null);
                }

                clientOptions.Endpoint = endpointUri;
            }

            var credential = new ApiKeyCredential(string.IsNullOrWhiteSpace(apiKey) ? "no-key" : apiKey);
            var openAiClient = new OpenAIClient(credential, clientOptions);
            innerClient = openAiClient.GetChatClient(model).AsIChatClient();
        }
        else
        {
            _logger.LogWarning("Unknown AI chat provider '{Provider}'; AI chat provider disabled.", provider);
            return (AiChatSettings.ProviderDisabled, null);
        }

        var instrumented = innerClient
            .AsBuilder()
            .UseOpenTelemetry(_loggerFactory, sourceName: TelemetrySourceName)
            .Build();

        return (normalizedProvider, instrumented);
    }
}
