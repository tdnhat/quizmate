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
    }
}
