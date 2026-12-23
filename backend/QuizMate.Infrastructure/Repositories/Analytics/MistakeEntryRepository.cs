using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Analytics
{
    public sealed class MistakeEntryRepository
        : Repository<MistakeEntry>, IMistakeEntryRepository
    {
        public MistakeEntryRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        // A delayed or repeated job must never resolve a newer mistake.
        public Task ResolvePracticeAsync(int studentId, int entryId, int wrongCount, DateTime now, CancellationToken token) =>
            DbSet.Where(entry => entry.StudentId == studentId && entry.Id == entryId &&
                    entry.WrongCount == wrongCount && !entry.IsResolved)
                .ExecuteUpdateAsync(update => update
                    .SetProperty(entry => entry.ConsecutiveCorrectCount, 1)
                    .SetProperty(entry => entry.IsResolved, true)
                    .SetProperty(entry => entry.ResolvedAt, now), token);

        public Task<List<MistakeEntry>> GetForBatchAsync(IReadOnlyCollection<int> studentIds
            , IReadOnlyCollection<int> questionIds
            , CancellationToken cancellationToken) =>
            DbSet.Where(entry => studentIds.Contains(entry.StudentId) && questionIds.Contains(entry.QuestionId))
                .ToListAsync(cancellationToken);

        public Task<List<MistakeEntry>> GetTopUnresolvedForSubjectAsync(int studentId
            , int subjectId
            , IReadOnlyCollection<int> excludedQuizIds
            , int limit
            , CancellationToken cancellationToken) =>
            DbSet.Where(entry => entry.StudentId == studentId
                    && !entry.IsResolved
                    && !excludedQuizIds.Contains(entry.QuizId)
                    && entry.Quiz.SubjectId == subjectId)
                .OrderByDescending(entry => entry.WrongCount)
                .ThenByDescending(entry => entry.LastWrongAt)
                .ThenBy(entry => entry.Id)
                .Take(limit)
                .Include(entry => entry.Question)
                    .ThenInclude(question => question.Answers)
                .AsSplitQuery()
                .ToListAsync(cancellationToken);

        public IQueryable<MistakeEntry> GetByStudentQuery(int studentId
            , bool includeResolved
            , int? subjectId
            , int? topicId
            , IReadOnlyCollection<int> excludedQuizIds)
        {
            var query = DbSet.Where(entry => entry.StudentId == studentId
                && !excludedQuizIds.Contains(entry.QuizId));

            if (!includeResolved)
            {
                query = query.Where(entry => !entry.IsResolved);
            }

            if (subjectId.HasValue)
            {
                var filterSubjectId = subjectId.Value;
                query = query.Where(entry => entry.Quiz.SubjectId == filterSubjectId);
            }

            if (topicId.HasValue)
            {
                var filterTopicId = topicId.Value;
                query = query.Where(entry => entry.TopicId == filterTopicId);
            }

            return query;
        }
    }
}
