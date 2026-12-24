using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Results.Entities;
using QuizMate.Domain.Results.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Results
{
    public sealed class ResultRepository
        : Repository<Result>, IResultRepository
    {
        private readonly IDbFactory<ApplicationDbContext> _dbFactory;
        private readonly TimeProvider _timeProvider;

        public ResultRepository(IDbFactory<ApplicationDbContext> dbFactory
            , TimeProvider timeProvider)
            : base(dbFactory)
        {
            _dbFactory = dbFactory;
            _timeProvider = timeProvider;
        }

        public Task<BestQuizResult?> GetBestAsync(int quizId
            , int userId
            , CancellationToken cancellationToken) =>
            SelectBest(GetBestQueryByQuiz(quizId, [userId])).FirstOrDefaultAsync(cancellationToken);

        public Task<List<BestQuizResult>> ListBestByQuizAsync(int quizId, CancellationToken cancellationToken) =>
            SelectBest(BestReleasedResults(quizId, [], allUsers: true)).ToListAsync(cancellationToken);

        private static IQueryable<BestQuizResult> SelectBest(IQueryable<Result> results) =>
            results.Select(result => new BestQuizResult(result.UserId
                , result.Score
                , result.MaxScore
                , result.TimeTaken
                , result.AttemptedAt));

        public IQueryable<Result> GetBestQueryByQuiz(int quizId, IReadOnlyCollection<int> userIds) =>
            BestReleasedResults(quizId, userIds.ToArray(), allUsers: false);

        private IQueryable<Result> BestReleasedResults(int quizId, int[] userIds, bool allUsers)
        {
            var now = _timeProvider.GetUtcNow().UtcDateTime;
            // Apply Assignment.AreAnswersRevealed before PostgreSQL DISTINCT ON so a hidden high score
            // cannot displace an earlier visible attempt. EF cannot express DISTINCT ON in LINQ.
            return DbSet.FromSql($"""
                SELECT DISTINCT ON (r."UserId") r.*
                FROM "result" r
                JOIN quiz publication ON publication."Id" = r."PublishedId"
                LEFT JOIN assignment a ON a.id = r.assignment_id
                WHERE r."QuizId" = {quizId}
                  AND r.retry_of_result_id IS NULL
                  AND (r.assignment_id IS NOT NULL OR publication.exam_settings IS NULL
                       OR (publication.exam_settings->>'ShowScore')::boolean
                       OR (publication.exam_settings->>'ClosesAt')::timestamptz <= {now})
                  AND ({allUsers} OR r."UserId" = ANY ({userIds}))
                  AND (r.assignment_id IS NULL OR a.mode = 'Practice'
                       OR (a.show_correct_answers_after_due AND (a.status = 'Closed' OR a.due_at <= {now})))
                ORDER BY r."UserId",
                         CASE WHEN r."MaxScore" > 0 THEN ROUND((r."Score"::numeric * 10000) / r."MaxScore") ELSE 0 END DESC,
                         r."TimeTaken" ASC,
                         r."AttemptedAt" ASC,
                         r."Id" ASC
                """).AsNoTracking();
        }

        public Task<List<int>> ListQuizIdsToRebuildAsync(DateTime resultsSinceUtc, DateTime releasedSinceUtc, CancellationToken cancellationToken)
        {
            var now = _timeProvider.GetUtcNow().UtcDateTime;
            // A long-running exam can release attempts older than the normal rebuild window.
            var released = _dbFactory.Set<Assignment>()
                .Where(assignment => assignment.ShowCorrectAnswersAfterDue
                    && assignment.DueAt >= releasedSinceUtc && assignment.DueAt <= now)
                .Select(assignment => assignment.QuizId);
            return GetQuery(result => result.RetryOfResultId == null && result.AttemptedAt >= resultsSinceUtc)
                .Select(result => result.QuizId)
                .Union(released)
                .ToListAsync(cancellationToken);
        }

        public async Task<List<Result>> LockAndListPendingAnalyticsAsync(int resultId, int userId, CancellationToken cancellationToken)
        {
            var database = _dbFactory.DbContext.Database;
            if (database.CurrentTransaction == null)
            {
                throw new InvalidOperationException("Processing analytics requires a transaction.");
            }

            // Different quizzes can update the same mastery. Reserve a negative lock namespace for student analytics.
            await database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock(-1, {userId})", cancellationToken);
            return await DbSet.AsTracking()
                .Where(result => result.UserId == userId && result.Id <= resultId && !result.AnalyticsProcessed)
                .OrderBy(result => result.AttemptedAt)
                .ThenBy(result => result.Id)
                .Include(result => result.Publication)
                .Include(result => result.ResultAnswers)
                    .ThenInclude(answer => answer.Question)
                .ToListAsync(cancellationToken);
        }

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

        public async Task<int> LockAndCountSoloAsync(int publishedId, int userId, CancellationToken cancellationToken)
        {
            var database = _dbFactory.DbContext.Database;
            if (database.CurrentTransaction == null)
                throw new InvalidOperationException("A solo attempt must be counted inside the submission transaction.");

            // Positive keys are assignments and -1 is reserved for analytics.
            await database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock({~publishedId}, {userId})", cancellationToken);
            return await DbSet.CountAsync(result => result.AssignmentId == null
                && result.PublishedId == publishedId && result.UserId == userId, cancellationToken);
        }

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
