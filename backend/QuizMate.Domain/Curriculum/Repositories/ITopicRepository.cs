using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;

namespace QuizMate.Domain.Curriculum.Repositories
{
    public interface ITopicRepository : IRepository<Topic>
    {
        Task<int> CountBySubjectAsync(int subjectId, CancellationToken cancellationToken);

        IQueryable<Topic> GetActiveOfficialQuery();

        Task<Topic?> FindByIdAsync(int id, CancellationToken cancellationToken);

        Task<bool> OfficialSlugExistsAsync(int subjectId, string slug, int? exceptTopicId, CancellationToken cancellationToken);

        Task<bool> CustomSlugExistsAsync(int ownerId, int subjectId, string slug, int? exceptTopicId, CancellationToken cancellationToken);

        IQueryable<Topic> GetActiveVisibleBySubjectQuery(int subjectId, int? callerId);

        IQueryable<Topic> GetActiveVisibleByIdQuery(int id, int? callerId, bool isAdmin);

        Task<bool> IsAncestorAsync(int topicId, int descendantId, CancellationToken cancellationToken);

        Task<bool> HasChildrenAsync(int topicId, CancellationToken cancellationToken);
    }
}
