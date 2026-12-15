using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Common;
using QuizMate.Contracts.Arcade;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Arcade.Entities;
using QuizMate.Domain.Arcade.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Arcade.Queries.Arcade
{
    internal sealed class ArcadeQueryService : IArcadeQueryService
    {
        private readonly IArcadeSessionRepository _arcadeSessionRepo;
        private readonly IArcadeChallengeRepository _arcadeChallengeRepo;
        private readonly IRepository<ArcadeChallengeProgress> _arcadeChallengeProgressRepo;
        private readonly IRepository<TreasureProgress> _treasureRepo;
        private readonly ITopicRepository _topicRepo;
        private readonly ICurrentUser _currentUser;

        public ArcadeQueryService(IArcadeSessionRepository arcadeSessionRepo
            , IArcadeChallengeRepository arcadeChallengeRepo
            , IRepository<ArcadeChallengeProgress> arcadeChallengeProgressRepo
            , IRepository<TreasureProgress> treasureRepo
            , ITopicRepository topicRepo
            , ICurrentUser currentUser)
        {
            _arcadeSessionRepo = arcadeSessionRepo;
            _arcadeChallengeRepo = arcadeChallengeRepo;
            _arcadeChallengeProgressRepo = arcadeChallengeProgressRepo;
            _treasureRepo = treasureRepo;
            _topicRepo = topicRepo;
            _currentUser = currentUser;
        }

        public async Task<TreasureProgressDto> TreasureAsync(CancellationToken ct)
        {
            var entry = await _treasureRepo.GetQuery(x => x.StudentId == _currentUser.Id).AsNoTracking().SingleOrDefaultAsync(ct);
            if (entry == null) return new(0, new int[5], [[], [], [], [], []], null, false);
            var state = entry.State;
            var run = state.Run;
            return new(entry.Version, state.Stars, state.Coins,
                run == null ? null : new TreasureCheckpoint(run.Level, run.Stage, run.Misses, run.Solved), state.Ended);
        }

        public Task<List<ArcadeTopicResponse>> TopicsAsync(CancellationToken cancellationToken) => CatalogueAsync(null, cancellationToken);

        public async Task<ArcadeTopicResponse> TopicAsync(int id, CancellationToken cancellationToken) =>
            (await CatalogueAsync(id, cancellationToken)).SingleOrDefault() ?? throw new NotFoundException("Topic not found.");

        private async Task<List<ArcadeTopicResponse>> CatalogueAsync(int? id, CancellationToken cancellationToken)
        {
            var counts = await _arcadeChallengeRepo.GetPlayableTopicCountsAsync(cancellationToken);
            if (counts.Count == 0 || (id.HasValue && !counts.ContainsKey(id.Value)))
            {
                return [];
            }

            var topicIds = id.HasValue ? new[] { id.Value } : counts.Keys.ToArray();
            var played = _arcadeChallengeProgressRepo.GetQuery(progress => progress.StudentId == _currentUser.Id);
            var open = _arcadeSessionRepo.GetQuery(session => session.StudentId == _currentUser.Id && session.FinishedAt == null);
            var rows = await _topicRepo.GetActiveOfficialQuery()
                .Where(topic => topicIds.Contains(topic.Id))
                .OrderBy(topic => topic.DisplayOrder).ThenBy(topic => topic.Id)
                .Select(topic => new
                {
                    topic.Id,
                    topic.Name,
                    Subject = topic.Subject.Name,
                    Grade = topic.Subject.Grade.Name,
                    ReviewCount = played.Count(progress => progress.TopicId == topic.Id && progress.NeedsReview),
                    LastPlayedAt = played.Where(progress => progress.TopicId == topic.Id)
                        .Max(progress => (DateTime?)progress.LastPlayedAt),
                    ActiveSessionId = open.Where(session => session.TopicId == topic.Id)
                        .OrderByDescending(session => session.StartedAt).ThenByDescending(session => session.Id)
                        .Select(session => (int?)session.Id).FirstOrDefault(),
                })
                .ToListAsync(cancellationToken);

            return rows.Select(row => new ArcadeTopicResponse(row.Id, row.Name, row.Subject, row.Grade,
                counts[row.Id], row.ReviewCount, row.LastPlayedAt, row.ActiveSessionId)).ToList();
        }

        private IQueryable<ArcadeSession> Owned() =>
            _arcadeSessionRepo.GetQuery(session => session.StudentId == _currentUser.Id).AsNoTracking();

        private async Task<ArcadeSession> LoadAsync(int id, CancellationToken cancellationToken) =>
            await Owned().Include(session => session.Turns).ThenInclude(turn => turn.Challenge)
                .Include(session => session.Turns).ThenInclude(turn => turn.Answer).SingleOrDefaultAsync(session => session.Id == id, cancellationToken)
                ?? throw new NotFoundException("Arcade session not found.");

        public async Task<ArcadeSessionResponse> SessionAsync(int id, CancellationToken cancellationToken)
        {
            var run = await LoadAsync(id, cancellationToken);
            return new(run.Id, run.TopicId, run.IsReview, run.StartedAt, run.FinishedAt,
                run.Turns.OrderBy(turn => turn.Position).Select(ArcadeResponseMapper.Item).ToArray());
        }

        public async Task<ArcadeSummaryResponse> SummaryAsync(int id, CancellationToken cancellationToken)
        {
            var run = await LoadAsync(id, cancellationToken);
            var score = run.GetSummary();
            var mistakes = run.Turns.Where(turn => !turn.IsRetry && !turn.Answer!.IsCorrect).OrderBy(turn => turn.Position).ToList();
            // A challenge appears once per main round, so its retry turn shares the challenge ID.
            var fixedIds = run.Turns.Where(turn => turn.IsRetry && turn.Answer?.IsCorrect == true)
                .Select(turn => turn.ChallengeId).ToHashSet();
            return new(run.Id, run.TopicId, run.FinishedAt!.Value, score.Total, score.FirstCorrect,
                score.Corrected, score.Remaining, mistakes.Select(ArcadeResponseMapper.Item).ToArray(),
                mistakes.Where(turn => fixedIds.Contains(turn.ChallengeId)).Select(turn => turn.Position).ToArray());
        }

        public Task<PagingResult<ArcadeHistoryResponse>> HistoryAsync(ArcadeHistoryRequest request, CancellationToken cancellationToken)
        {
            var runs = Owned().Where(session => session.FinishedAt != null);
            if (request.TopicId.HasValue)
            {
                runs = runs.Where(session => session.TopicId == request.TopicId.Value);
            }

            return runs.OrderByDescending(session => session.FinishedAt).ThenByDescending(session => session.Id)
                .Select(session => new ArcadeHistoryResponse(session.Id, session.TopicId, session.FinishedAt!.Value,
                    session.Turns.Count(turn => !turn.IsRetry),
                    session.Turns.Count(turn => !turn.IsRetry && turn.Answer!.IsCorrect),
                    session.Turns.Count(turn => turn.IsRetry && turn.Answer!.IsCorrect)))
                .ToPagingResultAsync(request, cancellationToken);
        }
    }
}
