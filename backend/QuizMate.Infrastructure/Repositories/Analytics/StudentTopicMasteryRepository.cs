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

        public IQueryable<StudentTopicMastery> GetByStudentQuery(int studentId) =>
            DbSet.Where(mastery => mastery.StudentId == studentId);
    }
}
