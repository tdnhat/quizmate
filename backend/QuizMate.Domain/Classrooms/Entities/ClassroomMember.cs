using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Classrooms.Entities
{
    public partial class ClassroomMember : FullAuditEntity, IAggregateRoot
    {
        protected ClassroomMember()
        {
        }

        public int ClassroomId { get; private set; }
        public int StudentId { get; private set; }
        public ClassroomMemberStatus Status { get; private set; } = ClassroomMemberStatus.Active;
        public DateTime JoinedAt { get; private set; }
        public DateTime? RemovedAt { get; private set; }

        public virtual Classroom Classroom { get; protected set; } = null!;
        public virtual AppUser Student { get; protected set; } = null!;
    }
}
