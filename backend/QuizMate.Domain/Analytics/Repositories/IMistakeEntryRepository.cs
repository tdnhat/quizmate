using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Analytics.Repositories
{
    public interface IMistakeEntryRepository : IRepository<MistakeEntry>
    {
        Task<MistakeEntry?> FindAsync(int studentId, int questionId, CancellationToken cancellationToken);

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
