using System.Runtime.CompilerServices;
using System.Text.Json;
using Microsoft.Extensions.AI;

namespace QuizMate.Infrastructure.AiChat;

/// <summary>Offline mock <see cref="IChatClient"/> used for local development and tests.</summary>
internal sealed class MockChatClient : IChatClient
{
    private readonly string _model;

    public MockChatClient(string? model)
    {
        _model = string.IsNullOrWhiteSpace(model) ? "mock-quizmate-v1" : model;
    }

    public Task<ChatResponse> GetResponseAsync(
        IEnumerable<ChatMessage> messages,
        ChatOptions? options = null,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        var lastUserPrompt = messages.LastOrDefault(m => m.Role == ChatRole.User)?.Text ?? string.Empty;
        var text = options?.ResponseFormat is ChatResponseFormatJson
            ? BuildStructuredPlaceholderJson(lastUserPrompt)
            : $"[Mock:{_model}] Received: {Truncate(lastUserPrompt, 240)}";

        var response = new ChatResponse(new ChatMessage(ChatRole.Assistant, text))
        {
            ModelId = _model,
            Usage = new UsageDetails
            {
                InputTokenCount = EstimateTokens(messages.Sum(m => m.Text?.Length ?? 0)),
                OutputTokenCount = EstimateTokens(text.Length),
            },
        };

        return Task.FromResult(response);
    }

    public async IAsyncEnumerable<ChatResponseUpdate> GetStreamingResponseAsync(
        IEnumerable<ChatMessage> messages,
        ChatOptions? options = null,
        [EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        var lastUserPrompt = messages.LastOrDefault(m => m.Role == ChatRole.User)?.Text ?? string.Empty;
        var reply = $"[Mock:{_model}] Received: {Truncate(lastUserPrompt, 240)}";
        var words = reply.Split(' ', StringSplitOptions.RemoveEmptyEntries);

        for (var i = 0; i < words.Length; i++)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var piece = i == 0 ? words[i] : $" {words[i]}";
            yield return new ChatResponseUpdate(ChatRole.Assistant, piece);
            await Task.Yield();
        }

        yield return new ChatResponseUpdate(ChatRole.Assistant,
        [
            new UsageContent(new UsageDetails
            {
                InputTokenCount = EstimateTokens(messages.Sum(m => m.Text?.Length ?? 0)),
                OutputTokenCount = EstimateTokens(reply.Length),
            }),
        ])
        {
            FinishReason = ChatFinishReason.Stop,
        };
    }

    public object? GetService(Type serviceType, object? serviceKey = null)
    {
        if (serviceKey is not null)
        {
            return null;
        }

        if (serviceType == typeof(ChatClientMetadata))
        {
            return new ChatClientMetadata("Mock", defaultModelId: _model);
        }

        return serviceType.IsInstanceOfType(this) ? this : null;
    }

    public void Dispose()
    {
    }

    private static string BuildStructuredPlaceholderJson(string prompt)
    {
        var topicHint = Truncate(prompt.ReplaceLineEndings(" "), 80);
        var questions = Enumerable.Range(1, 2).Select(index => new
        {
            targetQuestionId = (int?)null,
            text = $"[Mock:{topicHint}] Sample question {index}?",
            questionType = "SingleChoice",
            cognitiveLevel = "Understand",
            points = 1,
            explanation = $"Option A is correct for mock question {index}.",
            answers = new[]
            {
                new { text = "Option A", isCorrect = true, explanation = (string?)"Correct choice.", matchText = (string?)null, orderIndex = (int?)null },
                new { text = "Option B", isCorrect = false, explanation = (string?)null, matchText = (string?)null, orderIndex = (int?)null },
                new { text = "Option C", isCorrect = false, explanation = (string?)null, matchText = (string?)null, orderIndex = (int?)null },
                new { text = "Option D", isCorrect = false, explanation = (string?)null, matchText = (string?)null, orderIndex = (int?)null },
            },
        }).ToList();

        return JsonSerializer.Serialize(new
        {
            action = "Append",
            summary = "Generated 2 mock draft questions for preview.",
            questions,
            missingQuestionCount = 0,
        });
    }

    private static string Truncate(string value, int maxLength) =>
        value.Length <= maxLength ? value : value[..maxLength] + "...";

    private static long EstimateTokens(int charCount) => Math.Max(1, charCount / 4);
}
