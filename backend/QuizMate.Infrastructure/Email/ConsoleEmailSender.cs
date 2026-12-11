using QuizMate.Application.Abstractions.Email;

namespace QuizMate.Infrastructure.Email
{
    public sealed class ConsoleEmailSender : IEmailSender
    {
        private readonly ILogger<ConsoleEmailSender> _logger;

        public ConsoleEmailSender(ILogger<ConsoleEmailSender> logger)
        {
            _logger = logger;
        }

        public string ProviderName => "Console";

        public Task<EmailSendResult> SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
        {
            var messageId = $"console-{Guid.NewGuid():N}";
            _logger.LogInformation("Email [{MessageId}] To={To} Subject={Subject} Body={PlainTextBody}"
                , messageId
                , message.To
                , message.Subject
                , message.PlainTextBody);

            return Task.FromResult(new EmailSendResult(true, ProviderName, messageId));
        }
    }
}
