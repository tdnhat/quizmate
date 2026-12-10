using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Analytics.Repositories
{
    public interface IMistakeEntryRepository : IRepository<MistakeEntry>
    {
        Task<MistakeEntry?> FindAsync(int studentId, int questionId, CancellationToken cancellationToken);
    }
}
