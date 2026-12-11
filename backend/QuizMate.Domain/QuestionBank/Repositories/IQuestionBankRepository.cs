using QuizMate.Domain.Common;
using QuizMate.Domain.QuestionBank.Entities;

namespace QuizMate.Domain.QuestionBank.Repositories
{
    public interface IQuestionBankRepository : IRepository<QuestionBankItem>
    {
        Task<QuestionBankItem?> GetWithAnswersAsync(int id, CancellationToken cancellationToken);

        Task<List<QuestionBankItem>> GetListWithAnswersAsync(IReadOnlyCollection<int> ids, CancellationToken cancellationToken);

        Task<List<int>> GetAccessibleIdsByTopicAsync(int topicId
            , int teacherId
            , bool isAdmin
            , CancellationToken cancellationToken);

        Task<List<int>> GetPublicIdsBySubjectAsync(int subjectId
            , IReadOnlyCollection<int>? focusTopicIds
            , IReadOnlyCollection<int>? excludedIds
            , CancellationToken cancellationToken);

        IQueryable<QuestionBankItem> GetAccessibleByIdQuery(int id, int callerId, bool isAdmin);
    }
}
