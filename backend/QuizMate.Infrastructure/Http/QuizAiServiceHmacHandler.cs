using System.Globalization;
using Microsoft.Extensions.Options;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.Http;

/// <summary>
/// Signs every request to the AI service when <c>QuizAiService:ApiKey</c> and <c>QuizAiService:SecretKey</c> are
/// set: <see cref="RequestHeader.XApiKey"/>, <see cref="RequestHeader.XTimestamp"/> (Unix seconds) and
/// <see cref="RequestHeader.XHMACSignature"/> over the exact body sent, so the service can reject callers without
/// the secret and replays older than its tolerance. Without the keys requests go unsigned.
/// </summary>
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
            var signature = AuthorizationHelper.GenerateHmacSignature(body, timestamp, settings.SecretKey);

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
