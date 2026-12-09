using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories
{
    public class QuizRepository(ApplicationDbContext context) : IQuizRepository
    {
        public Task<(List<T> Items, int TotalCount)> ListAsync<T>(int? ownerId, QuizListFilter filter, Expression<Func<Quiz, T>> selection, CancellationToken cancellationToken)
        {
            var quizzes = context.Quizzes.AsNoTracking();
            if (ownerId != null)
            {
                quizzes = quizzes.Where(q => q.AppUserId == ownerId);
            }
            return quizzes.ListPageAsync(filter, selection, cancellationToken);
        }

        public Task<List<T>> ListByIdsAsync<T>(IReadOnlyCollection<int> ids, Expression<Func<Quiz, T>> selection, CancellationToken cancellationToken) =>
            context.Quizzes.AsNoTracking().Where(q => ids.Contains(q.Id)).Select(selection).ToListAsync(cancellationToken);

        public Task<T?> FindByIdAsync<T>(int id, Expression<Func<Quiz, T>> selection, CancellationToken cancellationToken, Expression<Func<Quiz, bool>>? scope = null) =>
            ApplyScope(context.Quizzes.AsNoTracking(), scope).Where(q => q.Id == id).Select(selection).FirstOrDefaultAsync(cancellationToken);

        public Task<T?> FindBySlugAsync<T>(string slug, Expression<Func<Quiz, T>> selection, CancellationToken cancellationToken, Expression<Func<Quiz, bool>>? scope = null) =>
            ApplyScope(context.Quizzes.AsNoTracking(), scope).Where(q => q.Slug == slug).Select(selection).FirstOrDefaultAsync(cancellationToken);

        public Task<bool> ExistsAsync(int id, CancellationToken cancellationToken, Expression<Func<Quiz, bool>>? scope = null) =>
            ApplyScope(context.Quizzes, scope).AnyAsync(q => q.Id == id, cancellationToken);

        public Task<bool> SlugExistsAsync(string slug, int? exceptQuizId, CancellationToken cancellationToken) =>
            context.Quizzes.AnyAsync(q => q.Slug == slug && q.Id != exceptQuizId, cancellationToken);

        public async Task<bool> IsImageUsedByOtherUserAsync(string publicId, int userId, CancellationToken cancellationToken)
        {
            // Stored image URLs end with ".../{folder}/{publicId}.{ext}"
            var escaped = publicId.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
            var pattern = $"%/{escaped}.%";

            return await context.Quizzes.AnyAsync(q =>
                    q.AppUserId != userId && q.Thumbnail != null && EF.Functions.Like(q.Thumbnail, pattern, "\\"), cancellationToken)
                || await context.Questions.AnyAsync(q =>
                    q.Quiz.AppUserId != userId && q.ImageUrl != null && EF.Functions.Like(q.ImageUrl, pattern, "\\"), cancellationToken);
        }

        public Task<Quiz?> GetWithQuestionsAsync(int id, CancellationToken cancellationToken, Expression<Func<Quiz, bool>>? scope = null) =>
            ApplyScope(context.Quizzes, scope)
                .Include(q => q.Questions)
                    .ThenInclude(q => q.Answers)
                .FirstOrDefaultAsync(q => q.Id == id, cancellationToken);

        private static IQueryable<Quiz> ApplyScope(IQueryable<Quiz> quizzes, Expression<Func<Quiz, bool>>? scope) =>
            scope == null ? quizzes : quizzes.Where(scope);

        public Task<int> IncrementCompletionsAsync(int quizId, CancellationToken cancellationToken) =>
            context.Quizzes.Where(quiz => quiz.Id == quizId).ExecuteUpdateAsync(
                setters => setters.SetProperty(quiz => quiz.Completions, quiz => quiz.Completions + 1),
                cancellationToken);

        public async Task<Quiz?> LockForUpdateAsync(int id, CancellationToken cancellationToken)
        {
            if (context.Database.CurrentTransaction == null)
            {
                throw new InvalidOperationException("A row lock lasts only until the transaction ends; call this inside one.");
            }

            // FOR NO KEY UPDATE does not block inserts that reference the quiz (their foreign key check takes
            // FOR KEY SHARE), so concurrent reviews of the same quiz wait here instead of deadlocking.
            var quizzes = await context.Quizzes
                .FromSql($"""SELECT * FROM "Quizzes" WHERE "Id" = {id} FOR NO KEY UPDATE""")
                .ToListAsync(cancellationToken);
            return quizzes.SingleOrDefault();
        }

        public void Add(Quiz quiz) => context.Quizzes.Add(quiz);

        public async Task RemoveWithDependentsAsync(int id, CancellationToken cancellationToken)
        {
            var quiz = await context.Quizzes
                .Include(q => q.Questions)
                .Include(q => q.Results)
                    .ThenInclude(r => r.ResultAnswers)
                .FirstAsync(q => q.Id == id, cancellationToken);

            // Rows that reference the quiz, its questions or answers without a cascading foreign key
            context.ResultAnswers.RemoveRange(quiz.Results.SelectMany(r => r.ResultAnswers));
            context.Results.RemoveRange(quiz.Results);

            var questionIds = quiz.Questions.Select(q => q.Id).ToList();
            context.QuizSessionAnswers.RemoveRange(await context.QuizSessionAnswers
                .Where(sa => questionIds.Contains(sa.QuestionId) || questionIds.Contains(sa.Answer.QuestionId))
                .ToListAsync(cancellationToken));

            context.SavedQuizzes.RemoveRange(await context.SavedQuizzes.Where(sq => sq.QuizId == id).ToListAsync(cancellationToken));

            var sessions = await context.QuizSessions.Where(s => s.QuizId == id).ToListAsync(cancellationToken);
            var sessionIds = sessions.Select(s => s.Id).ToList();
            context.QuizSessionParticipants.RemoveRange(await context.QuizSessionParticipants
                .Where(p => sessionIds.Contains(p.QuizSessionId))
                .ToListAsync(cancellationToken));
            context.QuizSessions.RemoveRange(sessions);

            // Questions and answers cascade from the quiz
            context.Quizzes.Remove(quiz);
        }
    }
}
