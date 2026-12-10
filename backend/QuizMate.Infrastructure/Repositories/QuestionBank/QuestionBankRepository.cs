using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.QuestionBank.Entities;
using QuizMate.Domain.QuestionBank.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.QuestionBank
{
    public sealed class QuestionBankRepository
        : Repository<QuestionBankItem>, IQuestionBankRepository
    {
        public QuestionBankRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<QuestionBankItem?> GetWithAnswersAsync(int id, CancellationToken cancellationToken) =>
            DbSet.Include(bankItem => bankItem.Answers.OrderBy(answer => answer.Index))
                .FirstOrDefaultAsync(bankItem => bankItem.Id == id, cancellationToken);

        public Task<List<QuestionBankItem>> GetListWithAnswersAsync(IReadOnlyCollection<int> ids, CancellationToken cancellationToken) =>
            DbSet.AsNoTracking()
                .Include(bankItem => bankItem.Answers.OrderBy(answer => answer.Index))
                .Where(bankItem => ids.Contains(bankItem.Id))
                .ToListAsync(cancellationToken);
    }
}
