using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Email.Entities
{
    public partial class OutboundEmail
    {
        public static OutboundEmail RecordSent(int? userId
            , string recipient
            , string subject
            , string templateKey
            , string provider
            , string? providerMessageId
            , DateTime sentAt) => new()
            {
                UserId = userId,
                Recipient = Truncate(recipient, RecipientMaxLength),
                Subject = Truncate(subject, SubjectMaxLength),
                TemplateKey = Truncate(templateKey, TemplateKeyMaxLength),
                Provider = Truncate(provider, ProviderMaxLength),
                ProviderMessageId = providerMessageId == null ? null : Truncate(providerMessageId, ProviderMessageIdMaxLength),
                Status = OutboundEmailStatus.Sent,
                SentAt = sentAt,
            };

        public static OutboundEmail RecordFailed(int? userId
            , string recipient
            , string subject
            , string templateKey
            , string provider
            , string? errorMessage) => new()
            {
                UserId = userId,
                Recipient = Truncate(recipient, RecipientMaxLength),
                Subject = Truncate(subject, SubjectMaxLength),
                TemplateKey = Truncate(templateKey, TemplateKeyMaxLength),
                Provider = Truncate(provider, ProviderMaxLength),
                Status = OutboundEmailStatus.Failed,
                ErrorMessage = errorMessage == null ? null : Truncate(errorMessage, ErrorMessageMaxLength),
            };

        private static string Truncate(string? value, int maxLength)
        {
            var trimmed = value?.Trim() ?? string.Empty;
            return trimmed.Length <= maxLength ? trimmed : trimmed[..maxLength];
        }
    }
}
