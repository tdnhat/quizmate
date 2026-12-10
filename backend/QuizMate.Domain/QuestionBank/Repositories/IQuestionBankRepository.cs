using QuizMate.Domain.Common;
using QuizMate.Domain.QuestionBank.Entities;

namespace QuizMate.Domain.QuestionBank.Repositories
{
    public interface IQuestionBankRepository : IRepository<QuestionBankItem>
    {
        Task<QuestionBankItem?> GetWithAnswersAsync(int id, CancellationToken cancellationToken);

        Task<List<QuestionBankItem>> GetListWithAnswersAsync(IReadOnlyCollection<int> ids, CancellationToken cancellationToken);
    }
}
