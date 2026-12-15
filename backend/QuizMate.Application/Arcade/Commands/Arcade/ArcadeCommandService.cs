using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Arcade;
using QuizMate.Domain.Arcade.Entities;
using QuizMate.Domain.Arcade.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Arcade.Commands.Arcade;

internal sealed class ArcadeCommandService(IArcadeSessionRepository sessions,
    IRepository<ArcadeChallenge> challenges, IRepository<ArcadeChallengeProgress> progress,
    IRepository<TreasureProgress> treasure, IRepository<Topic> topics, ICurrentUser user, IUnitOfWork work, TimeProvider clock) : IArcadeCommandService
{
    public Task<int> SaveTreasureAsync(TreasureProgressDto request, CancellationToken ct) =>
        work.ExecuteTransactionAsync(async token =>
        {
            // Two devices may both be saving their first checkpoint.
            await sessions.LockStudentAsync(user.Id, token);
            var entry = await treasure.GetAsync(x => x.StudentId == user.Id, token);
            var progress = entry ?? new TreasureProgress(user.Id);
            var run = request.Run;
            progress.Save(request.Version, new(request.Stars, request.Coins,
                run == null ? null : new TreasureRun(run.Level, run.Stage, run.Misses, run.Solved), request.Ended));
            if (entry == null) treasure.Add(progress);
            await work.SaveChangesAsync(token);
            return progress.Version;
        }, cancellationToken: ct);

    private async Task RequireTopicAsync(int id, CancellationToken ct)
    {
        if (!await topics.GetQuery().Active().AnyAsync(t => t.Id == id, ct))
            throw new NotFoundException("Topic not found.");
    }

    public async Task<int> ImportAsync(ImportArcadeRequest request, CancellationToken ct)
    {
        await RequireTopicAsync(request.TopicId, ct);
        if (request.Challenges is not { Length: > 0 and <= 100 })
            throw new BadRequestException("Import between one and 100 approved challenges.");

        var batch = new List<ArcadeChallenge>();
        var codes = new HashSet<string>();
        foreach (var row in request.Challenges)
        {
            if (row == null || !Enum.TryParse<ArcadeGame>(row.Game, true, out var game)
                || !string.Equals(game.ToString(), row.Game, StringComparison.OrdinalIgnoreCase))
                throw new BadRequestException("Unknown Arcade game.");
            var challenge = ArcadeChallenge.Create(request.TopicId, row.Code, row.Revision, game,
                new(row.Prompt, row.Choices, row.Slots, row.Steps, row.Accepted, row.Explanation, row.Scene));
            if (!codes.Add(challenge.Code)) throw new BadRequestException("Duplicate challenge code.");
            challenge.Approve();
            batch.Add(challenge);
        }
        challenges.AddRange(batch);
        await work.SaveChangesAsync(ct);
        return batch.Count;
    }

    public async Task<int> StartAsync(StartArcadeRequest request, CancellationToken ct)
    {
        await RequireTopicAsync(request.TopicId, ct);
        var pool = await challenges.GetQuery(c => c.TopicId == request.TopicId && c.IsApproved)
            .ToListAsync(ct);
        var played = await progress.GetQuery(r => r.StudentId == user.Id && r.TopicId == request.TopicId)
            .AsNoTracking().ToListAsync(ct);
        var session = ArcadeSession.Start(user.Id, request.TopicId, request.Review, pool,
            played.Where(r => r.NeedsReview).Select(r => r.ChallengeCode).ToHashSet(),
            played.ToDictionary(r => r.ChallengeCode, r => r.LastPlayedAt), clock.GetUtcNow().UtcDateTime);
        sessions.Add(session);
        await work.SaveChangesAsync(ct);
        return session.Id;
    }

    public Task<ArcadeFeedbackResponse> CheckAsync(int id, CheckArcadeRequest request, CancellationToken ct) =>
        UpdateAsync(id, async (session, token) =>
        {
            var attempt = session.Check(request.Position, request.RequestId, request.Answer, clock.GetUtcNow().UtcDateTime);
            var item = session.Turns.Single(i => i.Position == request.Position);
            if (attempt.Id == 0)
            {
                var code = item.Challenge.Code;
                var review = await progress.GetAsync(r => r.StudentId == user.Id
                    && r.TopicId == session.TopicId && r.ChallengeCode == code, token);
                if (review == null)
                {
                    review = ArcadeChallengeProgress.Create(user.Id, session.TopicId, code);
                    progress.Add(review);
                }
                review.Record(session, request.Position);
            }
            return ArcadeRead.Feedback(item);
        }, ct);

    public Task<int> RetryAsync(int id, CancellationToken ct) =>
        UpdateAsync(id, (session, _) =>
        {
            if (!session.Turns.Any(i => i.IsRetry)) session.RetryMistakes();
            return Task.FromResult(session.Id);
        }, ct);

    public Task<int> FinishAsync(int id, CancellationToken ct) =>
        UpdateAsync(id, (session, _) =>
        {
            session.Finish(clock.GetUtcNow().UtcDateTime);
            return Task.FromResult(session.Id);
        }, ct);

    private Task<T> UpdateAsync<T>(int id, Func<ArcadeSession, CancellationToken, Task<T>> update, CancellationToken ct) =>
        work.ExecuteTransactionAsync(async token =>
        {
            var session = await sessions.GetForUpdateAsync(id, user.Id, token)
                ?? throw new NotFoundException("Arcade session not found.");
            var result = await update(session, token);
            await work.SaveChangesAsync(token);
            return result;
        }, cancellationToken: ct);
}
