using QuizMate.Domain.Arcade.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Arcade.Repositories
{
    public interface IArcadeSessionRepository : IRepository<ArcadeSession>
    {
        Task LockStudentAsync(int studentId, CancellationToken ct);
        Task<ArcadeSession?> GetForUpdateAsync(int id, int studentId, CancellationToken cancellationToken);
    }
}
