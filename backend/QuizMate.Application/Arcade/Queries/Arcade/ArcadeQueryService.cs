using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Arcade;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Arcade.Entities;
using QuizMate.Domain.Arcade.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Arcade.Queries.Arcade;

internal sealed class ArcadeQueryService(IArcadeSessionRepository sessions,
    IRepository<ArcadeChallenge> challenges, IRepository<ArcadeChallengeProgress> progress,
    IRepository<TreasureProgress> treasure, IRepository<Topic> topics, ICurrentUser user) : IArcadeQueryService
{
    public async Task<TreasureProgressDto> TreasureAsync(CancellationToken ct)
    {
        var entry = await treasure.GetQuery(x => x.StudentId == user.Id).AsNoTracking().SingleOrDefaultAsync(ct);
        if (entry == null) return new(0, new int[5], [[], [], [], [], []], null, false);
        var state = entry.State;
        var run = state.Run;
        return new(entry.Version, state.Stars, state.Coins,
            run == null ? null : new TreasureCheckpoint(run.Level, run.Stage, run.Misses, run.Solved), state.Ended);
    }

    public Task<List<ArcadeTopicResponse>> TopicsAsync(CancellationToken ct) => Catalogue(null, ct);

    public async Task<ArcadeTopicResponse> TopicAsync(int id, CancellationToken ct) =>
        (await Catalogue(id, ct)).SingleOrDefault() ?? throw new NotFoundException("Topic not found.");

    private async Task<List<ArcadeTopicResponse>> Catalogue(int? id, CancellationToken ct)
    {
        var approved = challenges.GetQuery(c => c.IsApproved);
        var latest = approved.Where(c => !approved.Any(n => n.TopicId == c.TopicId
            && n.Code == c.Code && n.Revision > c.Revision));
        var played = progress.GetQuery(r => r.StudentId == user.Id);
        var open = sessions.GetQuery(s => s.StudentId == user.Id && s.FinishedAt == null);
        var active = topics.GetQuery().Active();
        if (id.HasValue) active = active.Where(t => t.Id == id.Value);
        return await active.Where(t => latest.Count(c => c.TopicId == t.Id) >= ArcadeSession.RoundSize
                && latest.Where(c => c.TopicId == t.Id).Select(c => c.Game).Distinct().Count() >= 2)
            .OrderBy(t => t.DisplayOrder).ThenBy(t => t.Id)
            .Select(t => new ArcadeTopicResponse(t.Id, t.Name, t.Subject.Name, t.Subject.Grade.Name,
                latest.Count(c => c.TopicId == t.Id),
                played.Count(r => r.TopicId == t.Id && r.NeedsReview),
                played.Where(r => r.TopicId == t.Id).Max(r => (DateTime?)r.LastPlayedAt),
                open.Where(s => s.TopicId == t.Id).OrderByDescending(s => s.StartedAt)
                    .ThenByDescending(s => s.Id).Select(s => (int?)s.Id).FirstOrDefault()))
            .ToListAsync(ct);
    }

    private IQueryable<ArcadeSession> Owned() =>
        sessions.GetQuery(s => s.StudentId == user.Id).AsNoTracking();

    private async Task<ArcadeSession> LoadAsync(int id, CancellationToken ct) =>
        await Owned().Include(s => s.Turns).ThenInclude(i => i.Challenge)
            .Include(s => s.Turns).ThenInclude(i => i.Answer).SingleOrDefaultAsync(s => s.Id == id, ct)
            ?? throw new NotFoundException("Arcade session not found.");

    public async Task<ArcadeSessionResponse> SessionAsync(int id, CancellationToken ct)
    {
        var run = await LoadAsync(id, ct);
        return new(run.Id, run.TopicId, run.IsReview, run.StartedAt, run.FinishedAt,
            run.Turns.OrderBy(i => i.Position).Select(ArcadeRead.Item).ToArray());
    }

    public async Task<ArcadeSummaryResponse> SummaryAsync(int id, CancellationToken ct)
    {
        var run = await LoadAsync(id, ct);
        var score = run.GetSummary();
        var mistakes = run.Turns.Where(i => !i.IsRetry && !i.Answer!.IsCorrect).OrderBy(i => i.Position).ToList();
        // A challenge appears once per main round, so its retry turn shares the challenge ID.
        var fixedIds = run.Turns.Where(i => i.IsRetry && i.Answer?.IsCorrect == true)
            .Select(i => i.ChallengeId).ToHashSet();
        return new(run.Id, run.TopicId, run.FinishedAt!.Value, score.Total, score.FirstCorrect,
            score.Corrected, score.Remaining, mistakes.Select(ArcadeRead.Item).ToArray(),
            mistakes.Where(i => fixedIds.Contains(i.ChallengeId)).Select(i => i.Position).ToArray());
    }

    public async Task<PagingResult<ArcadeHistoryResponse>> HistoryAsync(int? topicId, int page, int pageSize, CancellationToken ct)
    {
        if (page < 1 || pageSize is < 1 or > 100 || page > int.MaxValue / pageSize)
            throw new BadRequestException("Invalid page or page size.");
        var runs = Owned().Where(s => s.FinishedAt != null);
        if (topicId.HasValue) runs = runs.Where(s => s.TopicId == topicId.Value);
        var count = await runs.CountAsync(ct);
        var entries = await runs.OrderByDescending(s => s.FinishedAt).ThenByDescending(s => s.Id)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(s => new ArcadeHistoryResponse(s.Id, s.TopicId, s.FinishedAt!.Value,
                s.Turns.Count(i => !i.IsRetry), s.Turns.Count(i => !i.IsRetry && i.Answer!.IsCorrect),
                s.Turns.Count(i => i.IsRetry && i.Answer!.IsCorrect))).ToListAsync(ct);
        return new(entries, count, page, pageSize);
    }
}
