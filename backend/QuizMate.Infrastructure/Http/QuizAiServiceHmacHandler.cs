using System.Globalization;
using Microsoft.Extensions.Options;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.Http;

/// <summary>Signs the exact request body when both keys are configured. Requests are unsigned otherwise.</summary>
public sealed class QuizAiServiceHmacHandler : DelegatingHandler
{
    private readonly IOptions<QuizAiServiceSettings> _settings;
    private readonly TimeProvider _timeProvider;

    public QuizAiServiceHmacHandler(IOptions<QuizAiServiceSettings> settings, TimeProvider timeProvider)
    {
        _settings = settings;
        _timeProvider = timeProvider;
    }

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        var settings = _settings.Value;
        if (!string.IsNullOrEmpty(settings.ApiKey) && !string.IsNullOrEmpty(settings.SecretKey))
        {
            // The content is buffered (StringContent), so reading it here leaves it intact for sending
            var body = request.Content == null ? string.Empty : await request.Content.ReadAsStringAsync(cancellationToken);
            var timestamp = _timeProvider.GetUtcNow().ToUnixTimeSeconds().ToString(CultureInfo.InvariantCulture);
            var signature = HmacSignatureProvider.GenerateHmacSignature(body, timestamp, settings.SecretKey);

            SetHeader(request, RequestHeader.XApiKey, settings.ApiKey);
            SetHeader(request, RequestHeader.XTimestamp, timestamp);
            SetHeader(request, RequestHeader.XHMACSignature, signature);
        }

        return await base.SendAsync(request, cancellationToken);
    }

    private static void SetHeader(HttpRequestMessage request, string name, string value)
    {
        request.Headers.Remove(name);
        request.Headers.TryAddWithoutValidation(name, value);
    }
}
