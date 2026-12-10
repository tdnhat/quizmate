using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Classrooms.Repositories
{
    public interface IClassroomMemberRepository : IRepository<ClassroomMember>
    {
        Task<ClassroomMember?> FindAsync(int classroomId, int studentId, CancellationToken cancellationToken);

        Task<bool> IsActiveMemberAsync(int classroomId, int studentId, CancellationToken cancellationToken);
    }
}
