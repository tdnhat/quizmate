using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Account.Repositories
{
    public interface ITeacherProfileRepository : IRepository<TeacherProfile>
    {
        Task<TeacherProfile?> FindByUserIdAsync(int userId, CancellationToken cancellationToken);
    }
}
