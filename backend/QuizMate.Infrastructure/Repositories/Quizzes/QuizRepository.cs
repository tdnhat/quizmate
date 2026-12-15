using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Quizzes
{
    public sealed class QuizRepository
        : Repository<Quiz>, IQuizRepository
    {
        private readonly IDbFactory<ApplicationDbContext> _dbFactory;

        public QuizRepository(IDbFactory<ApplicationDbContext> dbFactory)
            : base(dbFactory)
        {
            _dbFactory = dbFactory;
        }

        private ApplicationDbContext Context => _dbFactory.DbContext;

        public override IQueryable<Quiz> GetQuery() => DbSet.Where(quiz => quiz.Status != QuizStatus.PublishedCopy);

        public Task<bool> IsImageUsedByOtherUserAsync(string publicId, int userId, CancellationToken cancellationToken) =>
            IsImageInUseAsync(publicId, userId, publishedCopiesOnly: false, cancellationToken);

        public Task<bool> IsImageInUseAsync(string publicId, CancellationToken cancellationToken) =>
            IsImageInUseAsync(publicId, null, publishedCopiesOnly: false, cancellationToken);

        public Task<bool> IsImageUsedByPublishedCopyOrBankItemAsync(string publicId, CancellationToken cancellationToken) =>
            IsImageInUseAsync(publicId, null, publishedCopiesOnly: true, cancellationToken);

        // Drafts and published copies both count, so a published image survives later draft edits.
        // Question bank items always count: importing an item copies its image URL into a quiz draft,
        // so cleaning up after that quiz must not delete the image the bank item still shows.
        private async Task<bool> IsImageInUseAsync(string publicId
            , int? excludedUserId
            , bool publishedCopiesOnly
            , CancellationToken cancellationToken)
        {
            // Stored image URLs end with ".../{folder}/{publicId}.{ext}"
            var escaped = publicId.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
            var pattern = $"%/{escaped}.%";

            return await DbSet.AnyAsync(quiz =>
                        (!publishedCopiesOnly || quiz.Status == QuizStatus.PublishedCopy)
                        && (excludedUserId == null || quiz.OwnerId != excludedUserId)
                        && quiz.Thumbnail != null && EF.Functions.Like(quiz.Thumbnail, pattern, "\\"), cancellationToken)
                || await Context.Questions.AnyAsync(question =>
                    (!publishedCopiesOnly || question.Quiz.Status == QuizStatus.PublishedCopy)
                    && (excludedUserId == null || question.Quiz.OwnerId != excludedUserId)
                    && question.ImageUrl != null && EF.Functions.Like(question.ImageUrl, pattern, "\\"), cancellationToken)
                || await Context.QuestionBankItems.AnyAsync(bankItem =>
                    (excludedUserId == null || bankItem.OwnerId != excludedUserId)
                    && bankItem.ImageUrl != null && EF.Functions.Like(bankItem.ImageUrl, pattern, "\\"), cancellationToken);
        }

        public Task<Quiz?> GetWithQuestionsAsync(int id
            , CancellationToken cancellationToken
            , Expression<Func<Quiz, bool>>? scope = null) =>
            IncludeQuestions(ApplyScope(GetQuery(), scope))
                .AsSplitQuery()
                .FirstOrDefaultAsync(quiz => quiz.Id == id, cancellationToken);

        public Task<Quiz?> FindDraftWithQuestionsAsync(int quizId, CancellationToken cancellationToken) =>
            IncludeQuestions(GetQuery().AsNoTracking())
                // Preflight needs the version and all draft content from the same database snapshot.
                .AsSingleQuery()
                .FirstOrDefaultAsync(quiz => quiz.Id == quizId, cancellationToken);

        public Task<Quiz?> FindPublishedCopyAsync(int quizId, int publishedId, CancellationToken cancellationToken) =>
            IncludeQuestions(DbSet.AsNoTracking())
                .AsSplitQuery()
                .FirstOrDefaultAsync(copy => copy.Id == publishedId
                    && copy.Status == QuizStatus.PublishedCopy
                    && copy.OriginalQuizId == quizId, cancellationToken);

        public IQueryable<Quiz> GetPublishedCopies(int quizId) =>
            DbSet.Where(copy => copy.Status == QuizStatus.PublishedCopy && copy.OriginalQuizId == quizId);

        public Task DeleteAsync(int quizId, CancellationToken cancellationToken) =>
            GetQuery().Where(quiz => quiz.Id == quizId).ExecuteDeleteAsync(cancellationToken);

        private static IQueryable<Quiz> IncludeQuestions(IQueryable<Quiz> quizzes) =>
            quizzes.Include(quiz => quiz.Questions.OrderBy(question => question.Index))
                .ThenInclude(question => question.Answers.OrderBy(answer => answer.Index));

        private static IQueryable<Quiz> ApplyScope(IQueryable<Quiz> quizzes, Expression<Func<Quiz, bool>>? scope) =>
            scope == null ? quizzes : quizzes.Where(scope);
    }
}
