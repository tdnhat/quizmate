using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Classrooms.Entities
{
    public class ClassroomGroupMember : Entity
    {
        protected ClassroomGroupMember()
        {
        }

        public int ClassroomGroupId { get; private set; }
        public int StudentId { get; private set; }

        public virtual ClassroomGroup ClassroomGroup { get; protected set; } = null!;
        public virtual AppUser Student { get; protected set; } = null!;

        internal static ClassroomGroupMember Create(int studentId) => new()
        {
            StudentId = studentId,
        };
    }
}
