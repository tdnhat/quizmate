using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Analytics.Repositories
{
    public interface IStudentTopicMasteryRepository : IRepository<StudentTopicMastery>
    {
        Task<StudentTopicMastery?> FindAsync(int studentId, int topicId, CognitiveLevel cognitiveLevel, CancellationToken cancellationToken);
    }
}
