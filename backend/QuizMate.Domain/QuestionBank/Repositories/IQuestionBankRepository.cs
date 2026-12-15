using QuizMate.Domain.Common;
using QuizMate.Domain.QuestionBank.Entities;

namespace QuizMate.Domain.QuestionBank.Repositories
{
    public interface IQuestionBankRepository : IRepository<QuestionBankItem>
    {
        Task<QuestionBankItem?> GetWithAnswersAsync(int id, CancellationToken cancellationToken);

        IQueryable<QuestionBankItem> GetScopedQuery(QuestionBankScope scope, int callerId, bool isAdmin);

        Task<List<int>> SampleIdsAsync(IQueryable<QuestionBankItem> query, int count, CancellationToken cancellationToken);

        Task<List<QuestionBankItem>> GetListWithAnswersAsync(IQueryable<QuestionBankItem> query,
            IReadOnlyCollection<int> ids, CancellationToken cancellationToken);
    }
}
