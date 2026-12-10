using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Classrooms
{
    public sealed class ClassroomMemberRepository
        : Repository<ClassroomMember>, IClassroomMemberRepository
    {
        public ClassroomMemberRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<ClassroomMember?> FindAsync(int classroomId, int studentId, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(member => member.ClassroomId == classroomId && member.StudentId == studentId, cancellationToken);

        public Task<bool> IsActiveMemberAsync(int classroomId, int studentId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(member => member.ClassroomId == classroomId
                && member.StudentId == studentId
                && member.Status == ClassroomMemberStatus.Active, cancellationToken);
    }
}
