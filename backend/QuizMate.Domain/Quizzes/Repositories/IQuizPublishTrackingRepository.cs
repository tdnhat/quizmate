using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Repositories
{
    public interface IQuizPublishTrackingRepository : IRepository<QuizPublishTracking>
    {
        IQueryable<QuizPublishTracking> GetByIdForQuizQuery(int trackingId, int quizId);
    }
}
