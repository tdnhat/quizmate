using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Account.Entities
{
    public partial class ParentStudentLink : FullAuditEntity, IAggregateRoot
    {
        public const int InviteCodeMaxLength = 16;

        protected ParentStudentLink()
        {
        }

        public int ParentId { get; private set; }
        public int? StudentId { get; private set; }
        public ParentStudentLinkType LinkType { get; private set; }
        public ParentStudentLinkStatus Status { get; private set; }
        public string? InviteCode { get; private set; }
        public DateTime? InviteExpiresAt { get; private set; }
        public DateTime? LinkedAt { get; private set; }

        public virtual AppUser Parent { get; protected set; } = null!;
        public virtual AppUser? Student { get; protected set; }
    }
}
