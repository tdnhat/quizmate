using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Quizzes
{
    public sealed class QuizPublishTrackingRepository
        : Repository<QuizPublishTracking>, IQuizPublishTrackingRepository
    {
        public QuizPublishTrackingRepository(IDbFactory<ApplicationDbContext> dbFactory)
            : base(dbFactory)
        {
        }

        public IQueryable<QuizPublishTracking> GetByIdForQuizQuery(int trackingId, int quizId) =>
            DbSet.Where(tracking => tracking.Id == trackingId && tracking.QuizId == quizId);
    }
}
