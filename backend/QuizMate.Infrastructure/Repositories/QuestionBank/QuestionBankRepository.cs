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

        public Task<List<int>> GetAccessibleIdsByTopicAsync(int topicId
            , int teacherId
            , bool isAdmin
            , CancellationToken cancellationToken) =>
            DbSet.Where(bankItem => bankItem.TopicId == topicId
                    && (isAdmin || bankItem.IsPublic || bankItem.OwnerId == teacherId))
                .Select(bankItem => bankItem.Id)
                .ToListAsync(cancellationToken);

        public Task<List<int>> GetPublicIdsBySubjectAsync(int subjectId
            , IReadOnlyCollection<int>? focusTopicIds
            , IReadOnlyCollection<int>? excludedIds
            , CancellationToken cancellationToken)
        {
            var query = DbSet.Where(bankItem => bankItem.SubjectId == subjectId && bankItem.IsPublic);

            if (focusTopicIds is { Count: > 0 })
            {
                query = query.Where(bankItem => bankItem.TopicId != null
                    && focusTopicIds.Contains(bankItem.TopicId.Value));
            }

            if (excludedIds is { Count: > 0 })
            {
                query = query.Where(bankItem => !excludedIds.Contains(bankItem.Id));
            }

            return query.Select(bankItem => bankItem.Id).ToListAsync(cancellationToken);
        }

        public IQueryable<QuestionBankItem> GetAccessibleByIdQuery(int id, int callerId, bool isAdmin) =>
            DbSet.Where(bankItem => bankItem.Id == id
                && (bankItem.IsPublic || isAdmin || bankItem.OwnerId == callerId));
    }
}
