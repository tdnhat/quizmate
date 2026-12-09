using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Entities;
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

        public Task<bool> SlugExistsAsync(string slug, int? exceptQuizId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(q => q.Slug == slug && q.Id != exceptQuizId, cancellationToken);

        public Task<bool> IsImageUsedByOtherUserAsync(string publicId, int userId, CancellationToken cancellationToken) =>
            IsImageInUseAsync(publicId, userId, cancellationToken);

        public Task<bool> IsImageInUseAsync(string publicId, CancellationToken cancellationToken) =>
            IsImageInUseAsync(publicId, null, cancellationToken);

        private async Task<bool> IsImageInUseAsync(string publicId, int? excludedUserId, CancellationToken cancellationToken)
        {
            // Stored image URLs end with ".../{folder}/{publicId}.{ext}"
            var escaped = publicId.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
            var pattern = $"%/{escaped}.%";

            return await DbSet.AnyAsync(q =>
                    (excludedUserId == null || q.AppUserId != excludedUserId) &&
                    q.Thumbnail != null && EF.Functions.Like(q.Thumbnail, pattern, "\\"), cancellationToken)
                || await Context.Questions.AnyAsync(q =>
                    (excludedUserId == null || q.Quiz.AppUserId != excludedUserId) &&
                    q.ImageUrl != null && EF.Functions.Like(q.ImageUrl, pattern, "\\"), cancellationToken);
        }

        public Task<Quiz?> GetWithQuestionsAsync(int id, CancellationToken cancellationToken, Expression<Func<Quiz, bool>>? scope = null) =>
            ApplyScope(DbSet, scope)
                .AsSplitQuery()
                .Include(q => q.Questions)
                    .ThenInclude(q => q.Answers)
                .FirstOrDefaultAsync(q => q.Id == id, cancellationToken);

        private static IQueryable<Quiz> ApplyScope(IQueryable<Quiz> quizzes, Expression<Func<Quiz, bool>>? scope) =>
            scope == null ? quizzes : quizzes.Where(scope);

        public Task<int> IncrementCompletionsAsync(int quizId, CancellationToken cancellationToken) =>
            DbSet.Where(quiz => quiz.Id == quizId).ExecuteUpdateAsync(
                setters => setters.SetProperty(quiz => quiz.Completions, quiz => quiz.Completions + 1),
                cancellationToken);

        public async Task<Quiz?> LockForUpdateAsync(int id, CancellationToken cancellationToken)
        {
            if (Context.Database.CurrentTransaction == null)
            {
                throw new InvalidOperationException("A row lock lasts only until the transaction ends; call this inside one.");
            }

            // FOR NO KEY UPDATE does not block inserts that reference the quiz (their foreign key check takes
            // FOR KEY SHARE), so concurrent reviews of the same quiz wait here instead of deadlocking.
            var quizzes = await DbSet
                .FromSql($"""SELECT * FROM "Quizzes" WHERE "Id" = {id} FOR NO KEY UPDATE""")
                .ToListAsync(cancellationToken);
            return quizzes.SingleOrDefault();
        }

        public async Task RemoveWithDependentsAsync(int id, CancellationToken cancellationToken)
        {
            var quiz = await DbSet
                .AsSplitQuery()
                .Include(q => q.Questions)
                .Include(q => q.Results)
                    .ThenInclude(r => r.ResultAnswers)
                .FirstAsync(q => q.Id == id, cancellationToken);

            // Rows that reference the quiz, its questions or answers without a cascading foreign key
            Context.ResultAnswers.RemoveRange(quiz.Results.SelectMany(r => r.ResultAnswers));
            Context.Results.RemoveRange(quiz.Results);

            var questionIds = quiz.Questions.Select(q => q.Id).ToList();
            Context.QuizSessionAnswers.RemoveRange(await Context.QuizSessionAnswers
                .Where(sa => questionIds.Contains(sa.QuestionId) || questionIds.Contains(sa.Answer.QuestionId))
                .ToListAsync(cancellationToken));

            Context.SavedQuizzes.RemoveRange(await Context.SavedQuizzes.Where(sq => sq.QuizId == id).ToListAsync(cancellationToken));

            var sessions = await Context.QuizSessions.Where(s => s.QuizId == id).ToListAsync(cancellationToken);
            var sessionIds = sessions.Select(s => s.Id).ToList();
            Context.QuizSessionParticipants.RemoveRange(await Context.QuizSessionParticipants
                .Where(p => sessionIds.Contains(p.QuizSessionId))
                .ToListAsync(cancellationToken));
            Context.QuizSessions.RemoveRange(sessions);

            // Questions and answers cascade from the quiz
            DbSet.Remove(quiz);
        }
    }
}
