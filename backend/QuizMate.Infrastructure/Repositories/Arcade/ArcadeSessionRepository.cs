using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Arcade.Entities;
using QuizMate.Domain.Arcade.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Arcade
{
    public sealed class ArcadeSessionRepository
        : Repository<ArcadeSession>, IArcadeSessionRepository
    {
        public ArcadeSessionRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public async Task LockStudentAsync(int studentId, CancellationToken ct)
        {
            await DbFactory.Set<QuizMate.Domain.Account.Entities.AppUser>()
                .FromSql($"SELECT * FROM \"AspNetUsers\" WHERE \"Id\" = {studentId} FOR UPDATE")
                .AsNoTracking().Select(u => u.Id).SingleAsync(ct);
        }

        public async Task<ArcadeSession?> GetForUpdateAsync(int id, int studentId, CancellationToken cancellationToken)
        {
            // Serialize review changes across sessions of the same learner. Load attempts after acquiring the lock.
            var session = await DbSet.FromSql($"""
                SELECT s.* FROM arcade_session s JOIN "AspNetUsers" u ON u."Id" = s.student_id
                WHERE s.id = {id} AND s.student_id = {studentId} FOR UPDATE OF s, u
                """).SingleOrDefaultAsync(cancellationToken);
            if (session == null)
            {
                return null;
            }
            await DbFactory.Entry(session).Collection(run => run.Turns).Query()
                .Include(turn => turn.Challenge).Include(turn => turn.Answer).LoadAsync(cancellationToken);
            return session;
        }
    }
}
