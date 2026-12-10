using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Classrooms
{
    public sealed class ClassroomRepository
        : Repository<Classroom>, IClassroomRepository
    {
        public ClassroomRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<Classroom?> FindByIdAsync(int id, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(classroom => classroom.Id == id, cancellationToken);

        public Task<Classroom?> FindByJoinCodeAsync(string joinCode, CancellationToken cancellationToken)
        {
            var normalized = joinCode.Trim().ToUpperInvariant();
            return DbSet.FirstOrDefaultAsync(classroom => classroom.JoinCode == normalized, cancellationToken);
        }

        public Task<bool> JoinCodeExistsAsync(string joinCode, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(classroom => classroom.JoinCode == joinCode, cancellationToken);
    }
}
