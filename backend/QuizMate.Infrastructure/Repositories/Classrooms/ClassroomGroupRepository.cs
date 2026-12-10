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
    }
}
