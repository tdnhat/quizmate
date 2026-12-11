using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Analytics.Repositories;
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

        public Task<List<StudentTopicMastery>> GetForBatchAsync(IReadOnlyCollection<int> studentIds
            , IReadOnlyCollection<int> topicIds
            , CancellationToken cancellationToken) =>
            DbSet.Where(mastery => studentIds.Contains(mastery.StudentId) && topicIds.Contains(mastery.TopicId))
                .ToListAsync(cancellationToken);

        public Task<List<int>> GetWeakestTopicIdsAsync(int studentId, int subjectId, int limit, CancellationToken cancellationToken) =>
            DbSet.Where(mastery => mastery.StudentId == studentId && mastery.SubjectId == subjectId)
                .GroupBy(mastery => mastery.TopicId)
                .Select(group => new { TopicId = group.Key, Score = group.Average(mastery => mastery.MasteryScore) })
                .OrderBy(topic => topic.Score)
                .ThenBy(topic => topic.TopicId)
                .Take(limit)
                .Select(topic => topic.TopicId)
                .ToListAsync(cancellationToken);

        public Task<List<int>> GetWeakStudentIdsAsync(int topicId
            , IReadOnlyCollection<int> studentIds
            , decimal threshold
            , CancellationToken cancellationToken) =>
            DbSet.Where(mastery => mastery.TopicId == topicId && studentIds.Contains(mastery.StudentId))
                .GroupBy(mastery => mastery.StudentId)
                .Select(group => new { StudentId = group.Key, Score = group.Average(mastery => mastery.MasteryScore) })
                .Where(student => student.Score < threshold)
                .OrderBy(student => student.StudentId)
                .Select(student => student.StudentId)
                .ToListAsync(cancellationToken);

        // The correlated Take is translated to ROW_NUMBER() OVER (PARTITION BY StudentId ...).
        public IQueryable<StudentTopicMastery> GetWeakestByStudentsQuery(IReadOnlyCollection<int> studentIds, int take) =>
            DbSet.Where(mastery => studentIds.Contains(mastery.StudentId))
                .Select(mastery => mastery.StudentId)
                .Distinct()
                .SelectMany(studentId => DbSet.Where(mastery => mastery.StudentId == studentId)
                    .OrderBy(mastery => mastery.MasteryScore)
                    .ThenBy(mastery => mastery.Id)
                    .Take(take));
    }
}
