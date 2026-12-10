using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;

namespace QuizMate.Domain.Curriculum.Repositories
{
    public interface ICurriculumRepository : IRepository<Curriculum>
    {
        Task<Curriculum?> FindByIdAsync(int id, CancellationToken cancellationToken);

        Task<bool> CodeExistsAsync(string code, int? exceptCurriculumId, CancellationToken cancellationToken);
    }
}
