using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;

namespace QuizMate.Domain.Curriculum.Repositories
{
    public interface ITopicRepository : IRepository<Topic>
    {
        Task<Topic?> FindByIdAsync(int id, CancellationToken cancellationToken);

        Task<bool> OfficialSlugExistsAsync(int subjectId, string slug, int? exceptTopicId, CancellationToken cancellationToken);

        Task<bool> CustomSlugExistsAsync(int ownerId, int subjectId, string slug, int? exceptTopicId, CancellationToken cancellationToken);
    }
}
