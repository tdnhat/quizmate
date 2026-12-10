using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Analytics
{
    public sealed class StudentTopicMasteryRepository
        : Repository<StudentTopicMastery>, IStudentTopicMasteryRepository
    {
        public StudentTopicMasteryRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<StudentTopicMastery?> FindAsync(int studentId
            , int topicId
            , CognitiveLevel cognitiveLevel
            , CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(mastery => mastery.StudentId == studentId
                && mastery.TopicId == topicId
                && mastery.CognitiveLevel == cognitiveLevel, cancellationToken);
    }
}
