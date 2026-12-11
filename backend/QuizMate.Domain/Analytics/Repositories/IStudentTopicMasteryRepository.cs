using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Analytics.Repositories
{
    public interface IStudentTopicMasteryRepository : IRepository<StudentTopicMastery>
    {
        /// <summary>Tracked rows for every student and topic pair in the two sets (a superset of the pairs the caller needs).</summary>
        Task<List<StudentTopicMastery>> GetForBatchAsync(IReadOnlyCollection<int> studentIds
            , IReadOnlyCollection<int> topicIds
            , CancellationToken cancellationToken);

        Task<List<int>> GetWeakestTopicIdsAsync(int studentId, int subjectId, int limit, CancellationToken cancellationToken);

        Task<List<int>> GetWeakStudentIdsAsync(int topicId
            , IReadOnlyCollection<int> studentIds
            , decimal threshold
            , CancellationToken cancellationToken);

        /// <summary>The <paramref name="take"/> lowest-scoring rows of each student, ranked in SQL.</summary>
        IQueryable<StudentTopicMastery> GetWeakestByStudentsQuery(IReadOnlyCollection<int> studentIds, int take);
    }
}
