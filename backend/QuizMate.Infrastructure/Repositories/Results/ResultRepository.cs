using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Results.Entities;
using QuizMate.Domain.Results.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Results
{
    public sealed class ResultRepository
        : Repository<Result>, IResultRepository
    {
        private readonly IDbFactory<ApplicationDbContext> _dbFactory;

        public ResultRepository(IDbFactory<ApplicationDbContext> dbFactory)
            : base(dbFactory)
        {
            _dbFactory = dbFactory;
        }

        public Task<BestQuizResult?> GetBestAsync(int quizId
            , int userId
            , CancellationToken cancellationToken) =>
            GetQuery(result => result.QuizId == quizId && result.UserId == userId)
                .AsNoTracking()
                .OrderByDescending(result => result.MaxScore > 0
                    ? Math.Round(((decimal)result.Score * 10000m) / result.MaxScore)
                    : 0m)
                .ThenBy(result => result.TimeTaken)
                .ThenBy(result => result.AttemptedAt)
                .ThenBy(result => result.Id)
                .Select(result => new BestQuizResult(result.UserId
                    , result.Score
                    , result.MaxScore
                    , result.TimeTaken
                    , result.AttemptedAt))
                .FirstOrDefaultAsync(cancellationToken);

        public Task<List<BestQuizResult>> ListBestByQuizAsync(int quizId, CancellationToken cancellationToken) =>
            // EF Core LINQ cannot express PostgreSQL DISTINCT ON, so the per-user best row selection uses FromSql
            // over ix_results_quiz_id_user_id.
            DbSet.FromSql($@"
                SELECT DISTINCT ON (""UserId"") *
                FROM ""result""
                WHERE ""QuizId"" = {quizId}
                ORDER BY ""UserId"",
                         CASE WHEN ""MaxScore"" > 0 THEN ROUND((""Score""::numeric * 10000) / ""MaxScore"") ELSE 0 END DESC,
                         ""TimeTaken"" ASC,
                         ""AttemptedAt"" ASC,
                         ""Id"" ASC")
                .AsNoTracking()
                .Select(result => new BestQuizResult(result.UserId
                    , result.Score
                    , result.MaxScore
                    , result.TimeTaken
                    , result.AttemptedAt))
                .ToListAsync(cancellationToken);

        public IQueryable<Result> GetBestQueryByQuiz(int quizId, IReadOnlyCollection<int> userIds)
        {
            if (userIds.Count == 0)
            {
                return GetQuery(result => false);
            }

            var userIdArray = userIds.ToArray();

            // EF Core LINQ cannot express PostgreSQL DISTINCT ON, so the per-user best row selection uses FromSql
            // and Application composes Select(QuizLeaderboardEntryResponse.GetSelection()) on top.
            return DbSet.FromSql($@"
                SELECT DISTINCT ON (""UserId"") *
                FROM ""result""
                WHERE ""QuizId"" = {quizId}
                  AND ""UserId"" = ANY ({userIdArray})
                ORDER BY ""UserId"",
                         CASE WHEN ""MaxScore"" > 0 THEN ROUND((""Score""::numeric * 10000) / ""MaxScore"") ELSE 0 END DESC,
                         ""TimeTaken"" ASC,
                         ""AttemptedAt"" ASC,
                         ""Id"" ASC");
        }

        public Task<List<int>> ListQuizIdsWithResultsSinceAsync(DateTime sinceUtc, CancellationToken cancellationToken) =>
            GetQuery(result => result.AttemptedAt >= sinceUtc)
                .AsNoTracking()
                .Select(result => result.QuizId)
                .Distinct()
                .ToListAsync(cancellationToken);

        public Task<Result?> FindLatestWithAnswersAsync(int quizId, int userId, CancellationToken cancellationToken) =>
            DbSet.Where(result => result.QuizId == quizId && result.UserId == userId)
                .OrderByDescending(result => result.AttemptedAt)
                .ThenByDescending(result => result.Id)
                .Include(result => result.Publication)
                .Include(result => result.ResultAnswers)
                    .ThenInclude(answer => answer.Question)
                .FirstOrDefaultAsync(cancellationToken);

        public IQueryable<Result> GetByStudentSinceQuery(int studentId, DateTime sinceUtc) =>
            DbSet.Where(result => result.UserId == studentId && result.AttemptedAt >= sinceUtc);

        public IQueryable<Result> GetByStudentsInPeriodQuery(IReadOnlyCollection<int> studentIds, DateTime fromUtc, DateTime toUtc) =>
            DbSet.Where(result => studentIds.Contains(result.UserId)
                && result.AttemptedAt >= fromUtc
                && result.AttemptedAt < toUtc);

        public IQueryable<Result> GetByAssignmentQuery(int assignmentId) =>
            DbSet.Where(result => result.AssignmentId == assignmentId);

        public IQueryable<Result> GetByAssignmentsQuery(IReadOnlyCollection<int> assignmentIds) =>
            DbSet.Where(result => result.AssignmentId.HasValue && assignmentIds.Contains(result.AssignmentId.Value));

        public async Task<int> LockAndCountByAssignmentAndUserAsync(int assignmentId, int userId, CancellationToken cancellationToken)
        {
            var database = _dbFactory.DbContext.Database;
            if (database.CurrentTransaction == null)
            {
                throw new InvalidOperationException("Counting assignment attempts for a submission requires a transaction.");
            }

            // LINQ cannot take a PostgreSQL advisory lock. It serializes one student's submissions to one assignment until commit.
            await database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock({assignmentId}, {userId})", cancellationToken);
            return await DbSet.CountAsync(result => result.AssignmentId == assignmentId && result.UserId == userId, cancellationToken);
        }
    }
}
