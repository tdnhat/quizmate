using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Email.Entities
{
    public partial class OutboundEmail : AuditEntity, IAggregateRoot
    {
        public const int RecipientMaxLength = 256;
        public const int SubjectMaxLength = 300;
        public const int TemplateKeyMaxLength = 100;
        public const int ProviderMaxLength = 50;
        public const int ProviderMessageIdMaxLength = 200;
        public const int ErrorMessageMaxLength = 1000;

        protected OutboundEmail()
        {
        }

        public int? UserId { get; private set; }
        public string Recipient { get; private set; } = string.Empty;
        public string Subject { get; private set; } = string.Empty;
        public string TemplateKey { get; private set; } = string.Empty;
        public string Provider { get; private set; } = string.Empty;
        public string? ProviderMessageId { get; private set; }
        public OutboundEmailStatus Status { get; private set; }
        public string? ErrorMessage { get; private set; }
        public DateTime? SentAt { get; private set; }

        public virtual AppUser? User { get; protected set; }
    }
}
