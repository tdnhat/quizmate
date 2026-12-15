using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Curriculum
{
    public sealed class TopicRepository
        : Repository<Topic>, ITopicRepository
    {
        public TopicRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public IQueryable<Topic> GetActiveOfficialQuery() =>
            DbSet.Where(topic => topic.IsOfficial && topic.IsActive && topic.Subject.IsActive
                && topic.Subject.Grade.IsActive && topic.Subject.Grade.Curriculum.IsActive);

        public Task<Topic?> FindByIdAsync(int id, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(topic => topic.Id == id, cancellationToken);

        public Task<bool> OfficialSlugExistsAsync(int subjectId, string slug, int? exceptTopicId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(topic => topic.IsOfficial
                && topic.SubjectId == subjectId
                && topic.Slug == slug
                && topic.Id != exceptTopicId, cancellationToken);

        public Task<bool> CustomSlugExistsAsync(int ownerId, int subjectId, string slug, int? exceptTopicId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(topic => !topic.IsOfficial
                && topic.OwnerId == ownerId
                && topic.SubjectId == subjectId
                && topic.Slug == slug
                && topic.Id != exceptTopicId, cancellationToken);

        public IQueryable<Topic> GetActiveVisibleBySubjectQuery(int subjectId, int? callerId) =>
            DbSet.Where(topic => topic.IsActive
                && topic.SubjectId == subjectId
                && (topic.IsOfficial || (callerId.HasValue && topic.OwnerId == callerId.Value)));

        public IQueryable<Topic> GetActiveVisibleByIdQuery(int id, int? callerId, bool isAdmin) =>
            DbSet.Where(topic => topic.Id == id
                && topic.IsActive
                && (topic.IsOfficial || isAdmin || (callerId.HasValue && topic.OwnerId == callerId.Value)));

        public Task<bool> HasChildrenAsync(int topicId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(child => child.ParentTopicId == topicId, cancellationToken);
    }
}
