using Microsoft.Extensions.Options;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Domain.Exceptions;
using QuizMate.Infrastructure.Settings;
using StackExchange.Redis;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Caching.Service;

[ScopedService(typeof(IRateLimitService))]
internal sealed class RateLimitService : IRateLimitService
{
    // INCR and start the window on the first hit in one step, so a key never stays without expiry
    private static readonly LuaScript HitScript = LuaScript.Prepare(@"
local count = redis.call('INCR', @key)
local ttl = redis.call('PTTL', @key)
if ttl < 0 then
    redis.call('PEXPIRE', @key, @windowMilliseconds)
    ttl = tonumber(@windowMilliseconds)
end
return { count, ttl }");

    // Read the count and its remaining window together, so the window cannot expire between the two reads
    private static readonly LuaScript PeekScript = LuaScript.Prepare(@"
local count = redis.call('GET', @key)
if not count then
    return { 0, -2 }
end
return { tonumber(count), redis.call('PTTL', @key) }");

    private readonly IDatabase _database;
    private readonly RateLimitSettings _rateLimitSettings;

    public RateLimitService(IConnectionMultiplexer connection, IOptions<RateLimitSettings> settings)
    {
        _database = connection.GetDatabase();
        _rateLimitSettings = settings.Value;
    }

    public async Task EnsureNotLimitedAsync(RateLimitPolicy policy, string partition, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var (rule, key) = GetRuleAndKey(policy, partition);

        var (count, ttl) = await EvaluateAsync(PeekScript, key, rule);
        if (count >= rule.PermitLimit)
        {
            throw new TooManyRequestsException(ttl);
        }
    }

    public async Task HitAsync(RateLimitPolicy policy, string partition, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var (rule, key) = GetRuleAndKey(policy, partition);

        var (count, ttl) = await EvaluateAsync(HitScript, key, rule);
        if (count > rule.PermitLimit)
        {
            throw new TooManyRequestsException(ttl);
        }
    }

    public async Task ResetAsync(RateLimitPolicy policy, string partition, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var (_, key) = GetRuleAndKey(policy, partition);
        await _database.KeyDeleteAsync(key);
    }

    private async Task<(long Count, TimeSpan RetryAfter)> EvaluateAsync(LuaScript script, string key, RateLimitRule rule)
    {
        var windowMilliseconds = rule.WindowSeconds * 1000L;
        var result = (RedisResult[])(await _database.ScriptEvaluateAsync(script, new
        {
            key = (RedisKey)key,
            windowMilliseconds,
        }))!;

        var ttlMilliseconds = (long)result[1];
        return ((long)result[0], TimeSpan.FromMilliseconds(ttlMilliseconds > 0 ? ttlMilliseconds : windowMilliseconds));
    }

    private (RateLimitRule Rule, string Key) GetRuleAndKey(RateLimitPolicy policy, string partition)
    {
        var (rule, policyName) = policy switch
        {
            RateLimitPolicy.LoginFailure => (_rateLimitSettings.LoginFailure, "login-failure"),
            RateLimitPolicy.QuizGeneration => (_rateLimitSettings.QuizGeneration, "quiz-generation"),
            RateLimitPolicy.ImageUpload => (_rateLimitSettings.ImageUpload, "image-upload"),
            RateLimitPolicy.CodeRedemption => (_rateLimitSettings.CodeRedemption, "code-redemption"),
            RateLimitPolicy.ChildUpgradeEmail => (_rateLimitSettings.ChildUpgradeEmail, "child-upgrade-email"),
            _ => throw new ArgumentOutOfRangeException(nameof(policy), policy, null),
        };

        return (rule, CacheKeys.RateLimitKey(policyName, partition));
    }
}
