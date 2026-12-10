using QuizMate.Domain.Common;

namespace QuizMate.Domain.Classrooms.Entities
{
    public partial class ClassroomGroup : FullAuditEntity, IAggregateRoot
    {
        public const int NameMaxLength = 100;
        public const int DescriptionMaxLength = 500;

        protected ClassroomGroup()
        {
        }

        public int ClassroomId { get; private set; }
        public string Name { get; private set; } = string.Empty;
        public string? Description { get; private set; }

        public virtual Classroom Classroom { get; protected set; } = null!;
        public virtual List<ClassroomGroupMember> GroupMembers { get; protected set; } = [];
    }
}
