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

        public IQueryable<QuestionBankItem> GetScopedQuery(QuestionBankScope scope, int callerId, bool isAdmin) =>
            scope switch
            {
                QuestionBankScope.Mine => DbSet.Where(item => item.OwnerId == callerId),
                QuestionBankScope.Public => DbSet.Where(item => item.IsPublic),
                QuestionBankScope.All => isAdmin ? DbSet : DbSet.Where(item => item.IsPublic || item.OwnerId == callerId),
                _ => throw new ArgumentOutOfRangeException(nameof(scope)),
            };

        public Task<List<int>> SampleIdsAsync(IQueryable<QuestionBankItem> query, int count, CancellationToken cancellationToken) =>
            query.OrderBy(item => EF.Functions.Random())
                .Select(item => item.Id)
                .Take(count)
                .ToListAsync(cancellationToken);

        public Task<List<QuestionBankItem>> GetListWithAnswersAsync(IQueryable<QuestionBankItem> query,
            IReadOnlyCollection<int> ids, CancellationToken cancellationToken) =>
            query.AsNoTracking()
                .Include(item => item.Answers.OrderBy(answer => answer.Index))
                .Where(item => ids.Contains(item.Id))
                .ToListAsync(cancellationToken);
    }
}
