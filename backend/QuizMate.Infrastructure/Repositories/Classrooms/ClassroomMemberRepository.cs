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

        public IQueryable<ClassroomMember> GetByClassroomQuery(int classroomId, bool includePending) =>
            DbSet.Where(member => member.ClassroomId == classroomId
                && (includePending
                    ? member.Status == ClassroomMemberStatus.Active || member.Status == ClassroomMemberStatus.Pending
                    : member.Status == ClassroomMemberStatus.Active));

        public IQueryable<int> GetActiveClassroomIdsQuery(int studentId) =>
            DbSet.Where(member => member.StudentId == studentId && member.Status == ClassroomMemberStatus.Active)
                .Select(member => member.ClassroomId);

        public Task<List<ClassroomStudent>> ListActiveStudentsAsync(int classroomId, CancellationToken cancellationToken) =>
            GetActiveByClassroomQuery(classroomId)
                .OrderBy(member => member.Student.DisplayName)
                .ThenBy(member => member.StudentId)
                .Select(member => new ClassroomStudent(member.StudentId, member.Student.UserName ?? string.Empty, member.Student.DisplayName))
                .ToListAsync(cancellationToken);

        private IQueryable<ClassroomMember> GetActiveByClassroomQuery(int classroomId) =>
            DbSet.Where(member => member.ClassroomId == classroomId
                && member.Status == ClassroomMemberStatus.Active);

        public Task<List<int>> GetActiveStudentIdsAsync(int classroomId, CancellationToken cancellationToken) =>
            GetActiveByClassroomQuery(classroomId)
                .Select(member => member.StudentId)
                .ToListAsync(cancellationToken);

        public Task<int> CountActiveByClassroomAsync(int classroomId, IReadOnlyCollection<int> studentIds, CancellationToken cancellationToken) =>
            GetActiveByClassroomQuery(classroomId)
                .Where(member => studentIds.Contains(member.StudentId))
                .CountAsync(cancellationToken);
    }
}
