using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Net.Mail;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Options;
using QuizMate.Application.Abstractions.Email;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.Email
{
    public sealed class ResendEmailSender : IEmailSender
    {
        private readonly HttpClient _httpClient;
        private readonly EmailSettings _settings;
        private readonly ILogger<ResendEmailSender> _logger;

        public ResendEmailSender(HttpClient httpClient
            , IOptions<EmailSettings> settings
            , ILogger<ResendEmailSender> logger)
        {
            _httpClient = httpClient;
            _settings = settings.Value;
            _logger = logger;
        }

        public string ProviderName => "Resend";

        public async Task<EmailSendResult> SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
        {
            if (!IsValidEmail(message.To))
            {
                return new EmailSendResult(false, ProviderName, ErrorMessage: $"Invalid recipient email address '{message.To}'.");
            }

            if (string.IsNullOrWhiteSpace(_settings.ResendApiKey))
            {
                return new EmailSendResult(false, ProviderName, ErrorMessage: "Resend API key is not configured.");
            }

            var from = string.IsNullOrWhiteSpace(_settings.FromName)
                ? _settings.FromAddress
                : $"{_settings.FromName} <{_settings.FromAddress}>";

            var payload = new ResendEmailRequest(from
                , [message.To]
                , message.Subject
                , message.HtmlBody
                , message.PlainTextBody
                , string.IsNullOrWhiteSpace(message.ReplyTo) ? null : message.ReplyTo);

            using var request = new HttpRequestMessage(HttpMethod.Post, new Uri(new Uri(_settings.ResendBaseUrl.TrimEnd('/') + "/"), "emails"))
            {
                Content = JsonContent.Create(payload),
            };
            if (message.IdempotencyKey != null)
            {
                request.Headers.Add("Idempotency-Key", message.IdempotencyKey);
            }
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _settings.ResendApiKey);

            try
            {
                using var response = await _httpClient.SendAsync(request, cancellationToken);
                var rawBody = await response.Content.ReadAsStringAsync(cancellationToken);
                if (!response.IsSuccessStatusCode)
                {
                    _logger.LogError("Resend email delivery failed with status {StatusCode}", (int)response.StatusCode);
                    return new EmailSendResult(false, ProviderName, ErrorMessage: $"HTTP {(int)response.StatusCode}");
                }

                var parsed = JsonSerializer.Deserialize<ResendEmailResponse>(rawBody);
                return new EmailSendResult(true, ProviderName, parsed?.Id);
            }
            catch (Exception ex) when (ex is not OperationCanceledException || !cancellationToken.IsCancellationRequested)
            {
                _logger.LogError("Resend email delivery failed with {ErrorType}", ex.GetType().Name);
                return new EmailSendResult(false, ProviderName, ErrorMessage: ex.GetType().Name);
            }
        }

        private static bool IsValidEmail(string email)
        {
            try
            {
                var address = new MailAddress(email);
                return address.Address == email;
            }
            catch
            {
                return false;
            }
        }

        private sealed record ResendEmailRequest(
            [property: JsonPropertyName("from")] string From,
            [property: JsonPropertyName("to")] string[] To,
            [property: JsonPropertyName("subject")] string Subject,
            [property: JsonPropertyName("html")] string Html,
            [property: JsonPropertyName("text")] string Text,
            [property: JsonPropertyName("reply_to"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? ReplyTo);

        private sealed record ResendEmailResponse([property: JsonPropertyName("id")] string? Id);
    }
}
