using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Classrooms.Entities
{
    public partial class ClassroomMember
    {
        public static ClassroomMember Join(int classroomId
            , int studentId
            , bool requireApproval
            , DateTime now)
        {
            if (classroomId <= 0 || studentId <= 0)
            {
                throw new BadRequestException("Valid classroom and student IDs are required.");
            }

            return new ClassroomMember
            {
                ClassroomId = classroomId,
                StudentId = studentId,
                Status = requireApproval ? ClassroomMemberStatus.Pending : ClassroomMemberStatus.Active,
                JoinedAt = now,
                RemovedAt = null,
            };
        }

        public void Approve(DateTime now)
        {
            if (Status != ClassroomMemberStatus.Pending)
            {
                throw new ConflictException("Only pending classroom members can be approved.");
            }

            Status = ClassroomMemberStatus.Active;
            JoinedAt = now;
            RemovedAt = null;
        }

        public void Remove(DateTime now)
        {
            if (Status == ClassroomMemberStatus.Removed)
            {
                return;
            }

            Status = ClassroomMemberStatus.Removed;
            RemovedAt = now;
        }

        public void Rejoin(DateTime now)
        {
            if (Status == ClassroomMemberStatus.Active)
            {
                throw new ConflictException("You are already a member of this classroom.");
            }

            if (Status == ClassroomMemberStatus.Pending)
            {
                throw new ConflictException("Your request to join this classroom is already pending approval.");
            }

            // A removed member may have been removed by the teacher, so coming back always needs approval.
            Status = ClassroomMemberStatus.Pending;
            JoinedAt = now;
            RemovedAt = null;
        }
    }
}
