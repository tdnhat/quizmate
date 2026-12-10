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

        public Task<MistakeEntry?> FindAsync(int studentId, int questionId, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(entry => entry.StudentId == studentId && entry.QuestionId == questionId, cancellationToken);
    }
}
