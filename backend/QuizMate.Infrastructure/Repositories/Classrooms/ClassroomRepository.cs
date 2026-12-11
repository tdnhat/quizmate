using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Enums;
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

        public IQueryable<Classroom> GetManagedByQuery(int teacherId, bool isAdmin) =>
            DbSet.Where(classroom => isAdmin || classroom.TeacherId == teacherId);

        public IQueryable<Classroom> GetEnrolledByStudentQuery(int studentId) =>
            DbSet.Where(classroom => classroom.Members.Any(member => member.StudentId == studentId
                && (member.Status == ClassroomMemberStatus.Active || member.Status == ClassroomMemberStatus.Pending)));
    }
}
