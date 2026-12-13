using System.Collections.Concurrent;
using System.Text.RegularExpressions;
using QuizMate.Application.Abstractions.Email;

namespace QuizMate.IntegrationTests.Infrastructure;

public sealed class FakeEmailSender : IEmailSender
{
    private readonly ConcurrentQueue<EmailMessage> _sent = new();

    public string ProviderName => "Fake";

    public IReadOnlyList<EmailMessage> Sent => _sent.ToArray();

    public Task<EmailSendResult> SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
    {
        _sent.Enqueue(message);
        return Task.FromResult(new EmailSendResult(true, ProviderName, $"fake-{Guid.NewGuid():N}"));
    }

    public EmailMessage LatestFor(string recipient) =>
        _sent.LastOrDefault(message => string.Equals(message.To, recipient, StringComparison.OrdinalIgnoreCase))
        ?? throw new InvalidOperationException($"No email was sent to '{recipient}'.");

    public string ExtractTokenFor(string recipient)
    {
        var message = LatestFor(recipient);
        var match = Regex.Match(message.PlainTextBody, @"[#?&]token=([^\s]+)");
        if (!match.Success)
        {
            throw new InvalidOperationException($"Could not extract token from email body for '{recipient}'.");
        }

        return Uri.UnescapeDataString(match.Groups[1].Value);
    }
}
