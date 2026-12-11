using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Account
{
    public sealed class TeacherProfileRepository
        : Repository<TeacherProfile>, ITeacherProfileRepository
    {
        public TeacherProfileRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<TeacherProfile?> FindByUserIdAsync(int userId, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(profile => profile.UserId == userId, cancellationToken);
    }
}
