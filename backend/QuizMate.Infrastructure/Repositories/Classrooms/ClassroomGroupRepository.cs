using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Classrooms
{
    public sealed class ClassroomGroupRepository
        : Repository<ClassroomGroup>, IClassroomGroupRepository
    {
        public ClassroomGroupRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<ClassroomGroup?> GetWithMembersAsync(int groupId, CancellationToken cancellationToken) =>
            DbSet.Include(group => group.GroupMembers)
                .FirstOrDefaultAsync(group => group.Id == groupId, cancellationToken);

        public Task<bool> ExistsInClassroomAsync(int groupId, int classroomId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(group => group.Id == groupId && group.ClassroomId == classroomId, cancellationToken);

        public Task<ClassroomGroup?> FindInClassroomAsync(int groupId, int classroomId, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(group => group.Id == groupId && group.ClassroomId == classroomId, cancellationToken);

        public IQueryable<ClassroomGroup> GetByClassroomQuery(int classroomId) =>
            DbSet.Where(group => group.ClassroomId == classroomId);

        public Task<List<ClassroomGroup>> ListWithStudentAsync(int classroomId, int studentId, CancellationToken cancellationToken) =>
            DbSet.Include(group => group.GroupMembers)
                .Where(group => group.ClassroomId == classroomId
                    && group.GroupMembers.Any(member => member.StudentId == studentId))
                .ToListAsync(cancellationToken);
    }
}
