using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Analytics.Repositories
{
    public interface IStudentTopicMasteryRepository : IRepository<StudentTopicMastery>
    {
        Task<StudentTopicMastery?> FindAsync(int studentId, int topicId, CognitiveLevel cognitiveLevel, CancellationToken cancellationToken);

        Task<List<int>> GetWeakestTopicIdsAsync(int studentId, int subjectId, int limit, CancellationToken cancellationToken);

        Task<List<int>> GetWeakStudentIdsAsync(int topicId
            , IReadOnlyCollection<int> studentIds
            , decimal threshold
            , CancellationToken cancellationToken);

        IQueryable<StudentTopicMastery> GetByStudentQuery(int studentId);
    }
}
