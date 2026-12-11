using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Account
{
    public sealed class StudentProfileRepository
        : Repository<StudentProfile>, IStudentProfileRepository
    {
        public StudentProfileRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<StudentProfile?> FindByUserIdAsync(int userId, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(profile => profile.UserId == userId, cancellationToken);
    }
}
