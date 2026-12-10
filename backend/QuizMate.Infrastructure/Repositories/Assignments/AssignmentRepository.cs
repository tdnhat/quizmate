using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Assignments
{
    public sealed class AssignmentRepository
        : Repository<Assignment>, IAssignmentRepository
    {
        public AssignmentRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<Assignment?> FindByIdAsync(int id, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(assignment => assignment.Id == id, cancellationToken);

        public Task<Assignment?> GetWithTargetsAsync(int id, CancellationToken cancellationToken) =>
            DbSet.Include(assignment => assignment.TargetGroup)
                .ThenInclude(group => group!.GroupMembers)
                .FirstOrDefaultAsync(assignment => assignment.Id == id, cancellationToken);
    }
}
