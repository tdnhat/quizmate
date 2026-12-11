using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Account.Entities
{
    public partial class EmailActionToken : AuditEntity, IAggregateRoot
    {
        public const int TargetEmailMaxLength = 256;
        public const int TokenHashMaxLength = 128;

        protected EmailActionToken()
        {
        }

        public int UserId { get; private set; }
        public EmailActionType ActionType { get; private set; }
        public string TargetEmail { get; private set; } = string.Empty;
        public string TokenHash { get; private set; } = string.Empty;
        public DateTime ExpiresAt { get; private set; }
        public DateTime? CompletedAt { get; private set; }
        public DateTime? RevokedAt { get; private set; }

        public virtual AppUser User { get; protected set; } = null!;
    }
}
