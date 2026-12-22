namespace QuizMate.Infrastructure.Settings;

public sealed class AiChatSettings
{
    public const string SectionName = "AiChat";

    public const string ProviderDisabled = "Disabled";
    public const string ProviderMock = "Mock";
    public const string ProviderOllama = "Ollama";
    public const string ProviderOpenAiCompatible = "OpenAiCompatible";

    /// <summary>Primary provider: Disabled, Mock, Ollama, or OpenAiCompatible.</summary>
    public string Provider { get; set; } = ProviderDisabled;

    public string? BaseUrl { get; set; }

    public string? ApiKey { get; set; }

    public string? Model { get; set; }

    /// <summary>Optional fallback provider used when the primary fails before streaming any chunk.</summary>
    public string? FallbackProvider { get; set; }

    public string? FallbackBaseUrl { get; set; }

    public string? FallbackApiKey { get; set; }

    public string? FallbackModel { get; set; }

    public int TimeoutSeconds { get; set; } = 45;

    /// <summary>AI calls one API instance may have in flight; later callers wait up to <see cref="TimeoutSeconds"/>.</summary>
    public int MaxConcurrentRequests { get; set; } = 4;

    public int MaxHistoryMessages { get; set; } = 12;

    public int MaxReaskAttempts { get; set; } = 2;

    public bool UseJsonSchemaResponseFormat { get; set; } = true;
}
