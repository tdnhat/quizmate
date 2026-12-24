using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Analytics.Repositories
{
    public interface IMistakeEntryRepository : IRepository<MistakeEntry>
    {
        Task ResolvePracticeAsync(int studentId, int entryId, int wrongCount, DateTime now, CancellationToken token);

        /// <summary>Tracked rows for every student and question pair in the two sets (a superset of the pairs the caller needs).</summary>
        Task<List<MistakeEntry>> GetForBatchAsync(IReadOnlyCollection<int> studentIds
            , IReadOnlyCollection<int> questionIds
            , CancellationToken cancellationToken);

        Task<List<MistakeEntry>> GetTopUnresolvedForSubjectAsync(int studentId
            , int subjectId
            , IReadOnlyCollection<int> excludedQuizIds
            , int limit
            , CancellationToken cancellationToken);

        IQueryable<MistakeEntry> GetByStudentQuery(int studentId
            , bool includeResolved
            , int? subjectId
            , int? topicId
            , IReadOnlyCollection<int> excludedQuizIds);
    }
}
