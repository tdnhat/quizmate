using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.QuizSessions.Repositories;
using QuizMate.Infrastructure.Data;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Repositories.QuizSessions
{
    public sealed class QuizSessionRepository
        : Repository<QuizSession>, IQuizSessionRepository
    {
        private readonly IDbFactory<ApplicationDbContext> _dbFactory;

        public QuizSessionRepository(IDbFactory<ApplicationDbContext> dbFactory)
            : base(dbFactory)
        {
            _dbFactory = dbFactory;
        }

        public Task<QuizSession?> FindWithPublicationAsync(int id, CancellationToken cancellationToken) =>
            DbSet
                .Include(session => session.Publication)
                .FirstOrDefaultAsync(session => session.Id == id, cancellationToken);

        public Task<QuizSession?> FindLiveAsync(int id, CancellationToken cancellationToken) =>
            DbSet
                .AsSplitQuery()
                .Include(session => session.Quiz)
                .Include(session => session.Publication)
                    .ThenInclude(publication => publication.Questions.OrderBy(question => question.Index).ThenBy(question => question.Id))
                        .ThenInclude(question => question.Answers.OrderBy(answer => answer.Index))
                .FirstOrDefaultAsync(session => session.Id == id, cancellationToken);

        public async Task<QuizSession?> FindForAnswerSubmissionAsync(int id, CancellationToken cancellationToken)
        {
            var database = _dbFactory.DbContext.Database;
            if (database.CurrentTransaction == null)
            {
                throw new InvalidOperationException("Answer submission requires a transaction.");
            }

            // LINQ cannot request a shared row lock. It blocks session updates while allowing other participants to answer.
            var lockedIds = await database.SqlQuery<int>($"""
                SELECT "Id" AS "Value"
                FROM "quiz_session"
                WHERE "Id" = {id}
                FOR SHARE
                """).ToListAsync(cancellationToken);

            // Only the session row: the caller loads the open question on its own.
            return lockedIds.Count == 0 ? null : await DbSet.FirstOrDefaultAsync(session => session.Id == id, cancellationToken);
        }

        public Task<Question?> FindPublishedQuestionAtAsync(int publishedId, int position, CancellationToken cancellationToken) =>
            position < 0
                ? Task.FromResult<Question?>(null)
                : PublishedQuestions(publishedId)
                    .OrderBy(question => question.Index)
                    .ThenBy(question => question.Id)
                    .Skip(position)
                    .FirstOrDefaultAsync(cancellationToken);

        public Task<Question?> FindPublishedQuestionAsync(int publishedId, int questionId, CancellationToken cancellationToken) =>
            PublishedQuestions(publishedId).FirstOrDefaultAsync(question => question.Id == questionId, cancellationToken);

        public Task<int> GetQuestionPositionAsync(Question question, CancellationToken cancellationToken) =>
            _dbFactory.DbContext.Questions.CountAsync(other => other.QuizId == question.QuizId
                && (other.Index < question.Index || (other.Index == question.Index && other.Id < question.Id)), cancellationToken);

        private IQueryable<Question> PublishedQuestions(int publishedId) =>
            _dbFactory.DbContext.Questions
                .AsNoTracking()
                .Include(question => question.Answers.OrderBy(answer => answer.Index))
                .Where(question => question.QuizId == publishedId);

        // The UPDATE re-checks status so it skips sessions the host has already started or ended.
        public Task<int> CompleteAbandonedAsync(DateTime waitingCreatedBefore
            , DateTime activeStartedBefore
            , DateTime now
            , CancellationToken cancellationToken) =>
            DbSet
                .Where(session => (session.Status == QuizSessionStatus.Waiting && session.CreatedAt < waitingCreatedBefore)
                    || (session.Status == QuizSessionStatus.Active && session.StartedAt < activeStartedBefore))
                .ExecuteUpdateAsync(setters => setters
                        .SetProperty(session => session.Status, QuizSessionStatus.Completed)
                        .SetProperty(session => session.AnalyticsProcessed, true)
                        .SetProperty(session => session.EndedAt, (DateTime?)now),
                    cancellationToken);

        public IQueryable<QuizSession> GetAccessibleByIdQuery(int id, int userId, bool isAdmin) =>
            DbSet.Where(session => session.Id == id
                && (session.Quiz.IsPublic
                    || session.HostId == userId
                    || session.Quiz.OwnerId == userId
                    || isAdmin
                    || session.Participants.Any(participant => participant.UserId == userId)));

        public IQueryable<QuizSession> GetByHostQuery(int hostId) =>
            DbSet.Where(session => session.HostId == hostId);

        public Task<int> ClaimPendingAnalyticsAsync(int sessionId, CancellationToken cancellationToken) =>
            DbSet.Where(session => session.Id == sessionId
                    && session.Status == QuizSessionStatus.Completed && !session.AnalyticsProcessed)
                .ExecuteUpdateAsync(setters => setters.SetProperty(session => session.AnalyticsProcessed, true)
                    , cancellationToken);

        public Task<QuizSession?> FindWithQuestionsAndAnswersAsync(int sessionId, CancellationToken cancellationToken) =>
            DbSet.Where(session => session.Id == sessionId)
                .Include(session => session.Publication)
                .Include(session => session.Participants)
                    .ThenInclude(participant => participant.Answers)
                        .ThenInclude(answer => answer.Question)
                .AsSplitQuery()
                .FirstOrDefaultAsync(cancellationToken);
    }
}
