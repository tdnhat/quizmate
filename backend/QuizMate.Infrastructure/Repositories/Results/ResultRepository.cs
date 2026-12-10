using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Results.Entities;
using QuizMate.Domain.Results.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Results
{
    public sealed class ResultRepository
        : Repository<Result>, IResultRepository
    {
        public ResultRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<BestQuizResult?> GetBestAsync(int quizId
            , int userId
            , CancellationToken cancellationToken) =>
            GetQuery(result => result.QuizId == quizId && result.AppUserId == userId)
                .AsNoTracking()
                .OrderByDescending(result => result.MaxScore > 0
                    ? Math.Round(((decimal)result.Score * 10000m) / result.MaxScore)
                    : 0m)
                .ThenBy(result => result.TimeTaken)
                .ThenBy(result => result.AttemptedAt)
                .ThenBy(result => result.Id)
                .Select(result => new BestQuizResult(result.AppUserId
                    , result.Score
                    , result.MaxScore
                    , result.TimeTaken
                    , result.AttemptedAt))
                .FirstOrDefaultAsync(cancellationToken);

        public Task<List<BestQuizResult>> ListBestByQuizAsync(int quizId, CancellationToken cancellationToken) =>
            // EF Core LINQ cannot express PostgreSQL DISTINCT ON, so the per-user best row selection uses FromSql
            // over ix_results_quiz_id_app_user_id.
            DbSet.FromSql($@"
                SELECT DISTINCT ON (""AppUserId"") *
                FROM ""Results""
                WHERE ""QuizId"" = {quizId}
                ORDER BY ""AppUserId"",
                         CASE WHEN ""MaxScore"" > 0 THEN ROUND((""Score""::numeric * 10000) / ""MaxScore"") ELSE 0 END DESC,
                         ""TimeTaken"" ASC,
                         ""AttemptedAt"" ASC,
                         ""Id"" ASC")
                .AsNoTracking()
                .Select(result => new BestQuizResult(result.AppUserId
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
                SELECT DISTINCT ON (""AppUserId"") *
                FROM ""Results""
                WHERE ""QuizId"" = {quizId}
                  AND ""AppUserId"" = ANY ({userIdArray})
                ORDER BY ""AppUserId"",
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
    }
}
