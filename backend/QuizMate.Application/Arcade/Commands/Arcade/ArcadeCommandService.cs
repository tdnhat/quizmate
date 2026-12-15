using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Arcade;
using QuizMate.Domain.Arcade.Entities;
using QuizMate.Domain.Arcade.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Arcade.Commands.Arcade
{
    internal sealed class ArcadeCommandService : IArcadeCommandService
    {
        private readonly IArcadeSessionRepository _arcadeSessionRepo;
        private readonly IArcadeChallengeRepository _arcadeChallengeRepo;
        private readonly IRepository<ArcadeChallengeProgress> _arcadeChallengeProgressRepo;
        private readonly IRepository<TreasureProgress> _treasureRepo;
        private readonly ITopicRepository _topicRepo;
        private readonly ICurrentUser _currentUser;
        private readonly IUnitOfWork _unitOfWork;
        private readonly TimeProvider _timeProvider;

        public ArcadeCommandService(IArcadeSessionRepository arcadeSessionRepo
            , IArcadeChallengeRepository arcadeChallengeRepo
            , IRepository<ArcadeChallengeProgress> arcadeChallengeProgressRepo
            , IRepository<TreasureProgress> treasureRepo
            , ITopicRepository topicRepo
            , ICurrentUser currentUser
            , IUnitOfWork unitOfWork
            , TimeProvider timeProvider)
        {
            _arcadeSessionRepo = arcadeSessionRepo;
            _arcadeChallengeRepo = arcadeChallengeRepo;
            _arcadeChallengeProgressRepo = arcadeChallengeProgressRepo;
            _treasureRepo = treasureRepo;
            _topicRepo = topicRepo;
            _currentUser = currentUser;
            _unitOfWork = unitOfWork;
            _timeProvider = timeProvider;
        }

        public Task<int> SaveTreasureAsync(TreasureProgressDto request, CancellationToken ct) =>
            _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                // Two devices may both be saving their first checkpoint.
                await _arcadeSessionRepo.LockStudentAsync(_currentUser.Id, token);
                var entry = await _treasureRepo.GetAsync(x => x.StudentId == _currentUser.Id, token);
                var progress = entry ?? new TreasureProgress(_currentUser.Id);
                var run = request.Run;
                progress.Save(request.Version, new(request.Stars, request.Coins,
                    run == null ? null : new TreasureRun(run.Level, run.Stage, run.Misses, run.Solved), request.Ended));
                if (entry == null) _treasureRepo.Add(progress);
                await _unitOfWork.SaveChangesAsync(token);
                return progress.Version;
            }, cancellationToken: ct);

        private async Task RequireTopicAsync(int id, CancellationToken cancellationToken)
        {
            if (!await _topicRepo.GetActiveOfficialQuery().AnyAsync(topic => topic.Id == id, cancellationToken))
            {
                throw new NotFoundException("Topic not found.");
            }
        }

        public async Task<int> ImportAsync(ImportArcadeRequest request, CancellationToken cancellationToken)
        {
            await RequireTopicAsync(request.TopicId, cancellationToken);
            if (request.Challenges is not { Length: > 0 and <= 100 })
            {
                throw new BadRequestException("Import between one and 100 approved challenges.");
            }

            var batch = new List<ArcadeChallenge>();
            var codes = new HashSet<string>();
            foreach (var row in request.Challenges)
            {
                if (row == null || !Enum.TryParse<ArcadeGame>(row.Game, true, out var game)
                    || !string.Equals(game.ToString(), row.Game, StringComparison.OrdinalIgnoreCase))
                {
                    throw new BadRequestException("Unknown Arcade game.");
                }
                var challenge = ArcadeChallenge.Create(request.TopicId, row.Code, row.Revision, game,
                    new(row.Prompt, row.Choices, row.Slots, row.Steps, row.Accepted, row.Explanation, row.Scene));
                if (!codes.Add(challenge.Code))
                {
                    throw new BadRequestException("Duplicate challenge code.");
                }
                challenge.Approve();
                batch.Add(challenge);
            }
            _arcadeChallengeRepo.AddRange(batch);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _arcadeChallengeRepo.InvalidateCatalogueAsync(CancellationToken.None);
            return batch.Count;
        }

        public async Task<int> StartAsync(StartArcadeRequest request, CancellationToken cancellationToken)
        {
            await RequireTopicAsync(request.TopicId, cancellationToken);
            var pool = await _arcadeChallengeRepo.GetLatestApprovedQuery()
                .Where(challenge => challenge.TopicId == request.TopicId)
                .ToListAsync(cancellationToken);
            var played = await _arcadeChallengeProgressRepo.GetQuery(progress => progress.StudentId == _currentUser.Id && progress.TopicId == request.TopicId)
                .AsNoTracking().ToListAsync(cancellationToken);
            var session = ArcadeSession.Start(_currentUser.Id, request.TopicId, request.Review, pool,
                played.Where(progress => progress.NeedsReview).Select(progress => progress.ChallengeCode).ToHashSet(),
                played.ToDictionary(progress => progress.ChallengeCode, progress => progress.LastPlayedAt), _timeProvider.GetUtcNow().UtcDateTime);
            _arcadeSessionRepo.Add(session);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return session.Id;
        }

        public Task<ArcadeFeedbackResponse> CheckAsync(int id, CheckArcadeRequest request, CancellationToken cancellationToken) =>
            UpdateAsync(id, async (session, token) =>
            {
                var attempt = session.Check(request.Position, request.RequestId, request.Answer, _timeProvider.GetUtcNow().UtcDateTime);
                var item = session.Turns.Single(turn => turn.Position == request.Position);
                if (attempt.Id == 0)
                {
                    var code = item.Challenge.Code;
                    var review = await _arcadeChallengeProgressRepo.GetAsync(progress => progress.StudentId == _currentUser.Id
                        && progress.TopicId == session.TopicId && progress.ChallengeCode == code, token);
                    if (review == null)
                    {
                        review = ArcadeChallengeProgress.Create(_currentUser.Id, session.TopicId, code);
                        _arcadeChallengeProgressRepo.Add(review);
                    }
                    review.Record(session, request.Position);
                }
                return ArcadeResponseMapper.Feedback(item);
            }, cancellationToken);

        public Task<int> RetryAsync(int id, CancellationToken cancellationToken) =>
            UpdateAsync(id, (session, _) =>
            {
                if (!session.Turns.Any(turn => turn.IsRetry))
                {
                    session.RetryMistakes();
                }
                return Task.FromResult(session.Id);
            }, cancellationToken);

        public Task<int> FinishAsync(int id, CancellationToken cancellationToken) =>
            UpdateAsync(id, (session, _) =>
            {
                session.Finish(_timeProvider.GetUtcNow().UtcDateTime);
                return Task.FromResult(session.Id);
            }, cancellationToken);

        private Task<T> UpdateAsync<T>(int id, Func<ArcadeSession, CancellationToken, Task<T>> update, CancellationToken cancellationToken) =>
            _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                var session = await _arcadeSessionRepo.GetForUpdateAsync(id, _currentUser.Id, token)
                    ?? throw new NotFoundException("Arcade session not found.");
                var result = await update(session, token);
                await _unitOfWork.SaveChangesAsync(token);
                return result;
            }, cancellationToken: cancellationToken);
    }
}
