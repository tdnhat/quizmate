using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Hangfire;
using Hangfire.States;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Application.Leaderboards;
using QuizMate.Application.Leaderboards.Jobs;
using QuizMate.Contracts.Leaderboards.Responses;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.Realtime.WebSockets;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Results.Entities;
using QuizMate.Domain.Results.Repositories;
using QuizMate.Infrastructure.Caching;
using QuizMate.Infrastructure.Data;
using QuizMate.Domain.Quizzes.Grading;
using QuizMate.IntegrationTests.Infrastructure;
using StackExchange.Redis;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class QuizLeaderboardTests(QuizMateApiFactory api)
{
    private WebApplicationFactory<Program> CreateWorkerHost(Action<IServiceCollection>? configureServices = null) =>
        api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("BackgroundJobs:Enabled", "true");
            builder.UseSetting("BackgroundJobs:WorkerCount", "1");
            builder.UseSetting("Database:MigrateOnStartup", "false");
            if (configureServices != null)
            {
                builder.ConfigureTestServices(configureServices);
            }
        });

    private async Task<int> SubmitAsync(
        HttpClient client,
        QuizResponse quiz,
        int correct,
        int timeTaken = 30)
    {
        var answers = (await api.GetPublishedQuestionsAsync(quiz)).Select((question, index) => new SubmitResultAnswerRequest
        {
            QuestionId = question.Id,
            AnswerId = question.Answers.First(answer => answer.IsCorrect == (index < correct)).Id,
        }).ToList();

        var response = await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = timeTaken,
            ResultAnswers = answers,
        });
        return await response.ShouldHaveStatus<int>(HttpStatusCode.Created);
    }

    private static async Task<QuizLeaderboardResponse> WaitForLeaderboardAsync(
        HttpClient client,
        int quizId,
        Func<QuizLeaderboardResponse, bool> predicate,
        int top = 10,
        int timeoutSeconds = 15)
    {
        var deadline = DateTime.UtcNow.AddSeconds(timeoutSeconds);
        QuizLeaderboardResponse? last = null;
        while (DateTime.UtcNow < deadline)
        {
            last = await client.GetAsync<QuizLeaderboardResponse>($"/api/quizzes/{quizId}/leaderboard?top={top}");
            if (predicate(last))
            {
                return last;
            }
            await Task.Delay(100);
        }

        Assert.Fail($"Leaderboard for quiz {quizId} did not match expected state within {timeoutSeconds}s. " +
                    $"Last count: {last?.TotalRankedUsers ?? -1}");
        return last!;
    }

    #region Happy cases

    [Fact]
    public async Task Submit_UpdatesLeaderboardAndKeepsEachUsersBestResult()
    {
        await using var host = CreateWorkerHost();
        var owner = await api.CreateUserAsync("owner");
        var quiz = await api.CreateQuizAsync(owner, questionCount: 4);
        var rankedUser = await api.CreateUserAsync();
        using var rankedUserClient = host.Client(rankedUser);

        await SubmitAsync(rankedUserClient, quiz, correct: 2, timeTaken: 40);
        var afterFirst = await WaitForLeaderboardAsync(
            rankedUserClient, quiz.Id, lb => lb.TotalRankedUsers == 1 && lb.Entries[0].Score == 2);
        Assert.Equal(rankedUser.Id, afterFirst.Entries[0].UserId);
        Assert.Equal(1, afterFirst.CurrentUserRank);

        // Worse score must not overwrite the rankedUser's better score.
        await SubmitAsync(rankedUserClient, quiz, correct: 1, timeTaken: 10);
        await Task.Delay(400);
        var afterWorse = await rankedUserClient.GetAsync<QuizLeaderboardResponse>($"/api/quizzes/{quiz.Id}/leaderboard");
        Assert.Single(afterWorse.Entries);
        Assert.Equal(2, afterWorse.Entries[0].Score);
        Assert.Equal(40, afterWorse.Entries[0].TimeTaken);

        // Higher score replaces the rankedUser's entry.
        await SubmitAsync(rankedUserClient, quiz, correct: 4, timeTaken: 50);
        var afterBetter = await WaitForLeaderboardAsync(
            rankedUserClient, quiz.Id, lb => lb.Entries.Count == 1 && lb.Entries[0].Score == 4);
        Assert.Equal(50, afterBetter.Entries[0].TimeTaken);
        Assert.Equal(1.0, afterBetter.Entries[0].PassRate, 3);
    }

    [Fact]
    public async Task Submit_EqualRatio_FasterAttemptRanksHigher()
    {
        await using var host = CreateWorkerHost();
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 4);
        var slowUser = await api.CreateUserAsync("slow");
        var fastUser = await api.CreateUserAsync("fast");

        await SubmitAsync(host.Client(slowUser), quiz, correct: 3, timeTaken: 60);
        await SubmitAsync(host.Client(fastUser), quiz, correct: 3, timeTaken: 15);

        var leaderboard = await WaitForLeaderboardAsync(
            // Top entries and the total are separate Redis reads, so wait until both include the second submit.
            host.Client(fastUser), quiz.Id, lb => lb.TotalRankedUsers == 2 && lb.Entries.Count == 2);

        Assert.Equal(new[] { fastUser.Id, slowUser.Id }, leaderboard.Entries.Select(e => e.UserId).ToArray());
        Assert.Equal(new[] { 1, 2 }, leaderboard.Entries.Select(e => e.Rank).ToArray());
        Assert.Equal(1, leaderboard.CurrentUserRank);
    }

    [Fact]
    public async Task GetLeaderboard_CurrentUserOutsideTop_ReturnsRankAndEntry()
    {
        await using var host = CreateWorkerHost();
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 4);
        var first = await api.CreateUserAsync("first");
        var second = await api.CreateUserAsync("second");
        var third = await api.CreateUserAsync("third");

        await SubmitAsync(host.Client(first), quiz, correct: 4, timeTaken: 20);
        await SubmitAsync(host.Client(second), quiz, correct: 3, timeTaken: 20);
        await SubmitAsync(host.Client(third), quiz, correct: 1, timeTaken: 20);

        var thirdClient = host.Client(third);
        await WaitForLeaderboardAsync(thirdClient, quiz.Id, lb => lb.TotalRankedUsers == 3);
        var topTwo = await thirdClient.GetAsync<QuizLeaderboardResponse>($"/api/quizzes/{quiz.Id}/leaderboard?top=2");

        Assert.Equal(3, topTwo.TotalRankedUsers);
        Assert.Equal(2, topTwo.Entries.Count);
        Assert.Equal(new[] { first.Id, second.Id }, topTwo.Entries.Select(e => e.UserId).ToArray());
        Assert.Equal(3, topTwo.CurrentUserRank);
        Assert.NotNull(topTwo.CurrentUserEntry);
        Assert.Equal(3, topTwo.CurrentUserEntry!.Rank);
        Assert.Equal(third.Id, topTwo.CurrentUserEntry.UserId);
    }

    [Fact]
    public async Task Submit_SubscriberReceivesLeaderboardUpdateAndUnsubscribeStopsUpdates()
    {
        await using var host = CreateWorkerHost();
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 4);
        var viewer = await api.CreateUserAsync("viewer");
        var rankedUser = await api.CreateUserAsync();
        await using var subscriber = await HubClient.ConnectAsync(host, viewer);

        await (await subscriber.PostAsync($"/api/quizzes/{quiz.Id}/leaderboard/subscription"))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        await SubmitAsync(host.Client(rankedUser), quiz, correct: 3, timeTaken: 25);

        var envelope = await subscriber.NextEnvelopeAsync(WebSocketEnum.MessageContentType.QuizLeaderboardUpdated, timeoutSeconds: 15);
        Assert.Equal("QuizLeaderboardHub", envelope.GetProperty("action").GetString());
        var payload = envelope.GetProperty("data").GetProperty("message");
        Assert.Equal(quiz.Id, payload.GetProperty("quizId").GetInt32());
        Assert.Equal(1, payload.GetProperty("totalRankedUsers").GetInt32());
        var entries = payload.GetProperty("entries");
        Assert.Equal(1, entries.GetArrayLength());
        Assert.Equal(rankedUser.Id, entries[0].GetProperty("userId").GetInt32());

        // Unsubscribe and verify subsequent updates no longer reach this connection.
        await (await subscriber.Http.DeleteAsync($"/api/quizzes/{quiz.Id}/leaderboard/subscription"))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        await SubmitAsync(host.Client(viewer), quiz, correct: 4, timeTaken: 10);
        await WaitForLeaderboardAsync(host.Client(viewer), quiz.Id, lb => lb.TotalRankedUsers == 2);
        await Assert.ThrowsAsync<TimeoutException>(() =>
            subscriber.NextEnvelopeAsync(WebSocketEnum.MessageContentType.QuizLeaderboardUpdated, timeoutSeconds: 1));
    }

    #endregion

    #region Resilience

    [Fact]
    public async Task GetLeaderboard_WhenRedisKeyDeleted_RebuildsFromDatabase()
    {
        await using var host = CreateWorkerHost();
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 4);
        var playerA = await api.CreateUserAsync("alpha");
        var playerB = await api.CreateUserAsync("beta");

        await SubmitAsync(host.Client(playerA), quiz, correct: 2, timeTaken: 20);
        await SubmitAsync(host.Client(playerB), quiz, correct: 4, timeTaken: 30);
        await WaitForLeaderboardAsync(host.Client(playerA), quiz.Id, lb => lb.TotalRankedUsers == 2);

        using (var scope = api.Services.CreateScope())
        {
            var redis = scope.ServiceProvider.GetRequiredService<IConnectionMultiplexer>().GetDatabase();
            await redis.KeyDeleteAsync(CacheKeys.QuizLeaderboard(quiz.Id));
        }

        var rebuilt = await host.Client(playerA).GetAsync<QuizLeaderboardResponse>($"/api/quizzes/{quiz.Id}/leaderboard");
        Assert.Equal(2, rebuilt.TotalRankedUsers);
        Assert.Equal(new[] { playerB.Id, playerA.Id }, rebuilt.Entries.Select(e => e.UserId).ToArray());
        Assert.Equal(2, rebuilt.CurrentUserRank);
        using (var scope = api.Services.CreateScope())
        {
            var redis = scope.ServiceProvider.GetRequiredService<IConnectionMultiplexer>().GetDatabase();
            Assert.Equal(2, await redis.SortedSetLengthAsync(CacheKeys.QuizLeaderboard(quiz.Id)));
        }
    }

    [Fact]
    public async Task GetLeaderboard_WhileAnotherRebuildHoldsTheLock_ReadsTheDatabaseWithoutWaiting()
    {
        await using var host = CreateWorkerHost();
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 4);
        var playerA = await api.CreateUserAsync("alpha");
        var playerB = await api.CreateUserAsync("beta");
        await SubmitAsync(host.Client(playerA), quiz, correct: 2, timeTaken: 20);
        await SubmitAsync(host.Client(playerB), quiz, correct: 4, timeTaken: 30);
        await WaitForLeaderboardAsync(host.Client(playerA), quiz.Id, lb => lb.TotalRankedUsers == 2);

        using var scope = api.Services.CreateScope();
        var redis = scope.ServiceProvider.GetRequiredService<IConnectionMultiplexer>().GetDatabase();
        await redis.KeyDeleteAsync(CacheKeys.QuizLeaderboard(quiz.Id));
        var store = scope.ServiceProvider.GetRequiredService<ILeaderboardStore>();
        await using (var heldLock = await store.TryAcquireRebuildLockAsync(quiz.Id, TimeSpan.FromSeconds(30), CancellationToken.None))
        {
            Assert.NotNull(heldLock);

            var response = await host.Client(playerA).GetAsync<QuizLeaderboardResponse>($"/api/quizzes/{quiz.Id}/leaderboard?top=1");

            Assert.Equal(2, response.TotalRankedUsers);
            Assert.Equal(playerB.Id, Assert.Single(response.Entries).UserId);
            Assert.Equal(2, response.CurrentUserRank);
            Assert.Equal(playerA.Id, response.CurrentUserEntry?.UserId);
            // The lock holder caches the ranking; this reader leaves the key to it.
            Assert.False(await redis.KeyExistsAsync(CacheKeys.QuizLeaderboard(quiz.Id)));
        }
    }

    [Fact]
    public async Task UpdateJob_RunTwice_ChangesNothingAndDoesNotPushDuplicate()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 4);
        var rankedUser = await api.CreateUserAsync();
        await SubmitAsync(api.Client(rankedUser), quiz, correct: 3, timeTaken: 20);

        await using var subscriber = await HubClient.ConnectAsync(api, await api.CreateUserAsync("viewer"));
        await (await subscriber.PostAsync($"/api/quizzes/{quiz.Id}/leaderboard/subscription"))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        using (var scope = api.Services.CreateScope())
        {
            var job = scope.ServiceProvider.GetRequiredService<UpdateQuizLeaderboardJob>();
            await job.ExecuteAsync(quiz.Id, rankedUser.Id, CancellationToken.None);
            await subscriber.NextAsync(WebSocketEnum.MessageContentType.QuizLeaderboardUpdated);

            // Second run with the same best score is a no-op and pushes nothing.
            await job.ExecuteAsync(quiz.Id, rankedUser.Id, CancellationToken.None);
        }

        await Assert.ThrowsAsync<TimeoutException>(() =>
            subscriber.NextAsync(WebSocketEnum.MessageContentType.QuizLeaderboardUpdated, timeoutSeconds: 1));
    }

    [Fact]
    public async Task Submit_ConcurrentSubmissionsBySameUser_KeepsHighestResult()
    {
        await using var host = CreateWorkerHost();
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 4);
        var rankedUser = await api.CreateUserAsync("concurrent");

        await Task.WhenAll(
            SubmitAsync(host.Client(rankedUser), quiz, correct: 1, timeTaken: 10),
            SubmitAsync(host.Client(rankedUser), quiz, correct: 4, timeTaken: 25),
            SubmitAsync(host.Client(rankedUser), quiz, correct: 2, timeTaken: 15));

        var leaderboard = await WaitForLeaderboardAsync(
            host.Client(rankedUser), quiz.Id, lb => lb.Entries.Count == 1 && lb.Entries[0].Score == 4);
        Assert.Single(leaderboard.Entries);
        Assert.Equal(4, leaderboard.Entries[0].Score);
        Assert.Equal(25, leaderboard.Entries[0].TimeTaken);
    }

    [Fact]
    public async Task RebuildQuizLeaderboardsJob_RebuildsRecentQuizAndPreservesBestScores()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 4);
        var rankedUser = await api.CreateUserAsync();
        await SubmitAsync(api.Client(rankedUser), quiz, correct: 3, timeTaken: 18);

        using (var scope = api.Services.CreateScope())
        {
            var redis = scope.ServiceProvider.GetRequiredService<IConnectionMultiplexer>().GetDatabase();
            await redis.KeyDeleteAsync(CacheKeys.QuizLeaderboard(quiz.Id));

            var job = scope.ServiceProvider.GetRequiredService<RebuildQuizLeaderboardsJob>();
            await job.ExecuteAsync(CancellationToken.None);

            var store = scope.ServiceProvider.GetRequiredService<ILeaderboardStore>();
            Assert.True(await store.ExistsAsync(quiz.Id, CancellationToken.None));
            var top = await store.GetTopAsync(quiz.Id, 10, CancellationToken.None);
            Assert.Single(top);
            Assert.Equal(rankedUser.Id, top[0].UserId);
        }
    }

    #endregion

    #region Failures and validation

    [Fact]
    public async Task Submit_RolledBackTransaction_DeletesDeferredJobAndDoesNotUpdateLeaderboard()
    {
        await using var host = CreateWorkerHost();
        var owner = await api.CreateUserAsync("owner");
        var quiz = await api.CreateQuizAsync(owner, questionCount: 2);
        var rankedUser = await api.CreateUserAsync("rolledback");
        var storage = host.Services.GetRequiredService<JobStorage>();

        await using var scope = host.Services.CreateAsyncScope();
        var unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var results = scope.ServiceProvider.GetRequiredService<IResultRepository>();

        var publication = await db.Quizzes
            .Include(q => q.Questions)
            .ThenInclude(q => q.Answers)
            .SingleAsync(q => q.Id == quiz.PublishedId);

        await Assert.ThrowsAsync<InvalidOperationException>(() => unitOfWork.ExecuteTransactionAsync(async ct =>
        {
            var answers = publication.Questions.Select(q => new SubmittedAnswerInput(q.Id, q.Answers.First(a => a.IsCorrect).Id));
            var result = Result.Submit(quiz.Id, publication, rankedUser.Id, 12, answers, DateTime.UtcNow);
            results.Add(result);
            await unitOfWork.SaveChangesAsync(ct);
            throw new InvalidOperationException("Simulated rollback after SaveChangesAsync");
        }));

        await Task.Delay(300);
        var leaderboard = await host.Client(owner).GetAsync<QuizLeaderboardResponse>($"/api/quizzes/{quiz.Id}/leaderboard");
        Assert.Empty(leaderboard.Entries);
        Assert.Equal(0, leaderboard.TotalRankedUsers);

        // Verify no deferred UpdateQuizLeaderboardJob remained scheduled or enqueued.
        var monitoring = storage.GetMonitoringApi();
        var scheduled = monitoring.ScheduledJobs(0, 50);
        Assert.DoesNotContain(scheduled, j =>
            j.Value?.Job?.Type == typeof(UpdateQuizLeaderboardJob) &&
            Equals(j.Value.Job.Args.FirstOrDefault(), quiz.Id));
    }

    [Fact]
    public async Task GetLeaderboard_PrivateQuiz_HiddenFromOtherUsers_VisibleToOwnerAndAdmin()
    {
        var owner = await api.CreateUserAsync("owner");
        var quiz = await api.CreateQuizAsync(owner, isPublic: false);
        var other = await api.CreateUserAsync("other");
        var admin = await api.CreateAdminAsync();

        await api.Client().GetJsonAsync($"/api/quizzes/{quiz.Id}/leaderboard", HttpStatusCode.Unauthorized);
        await api.Client(other).GetJsonAsync($"/api/quizzes/{quiz.Id}/leaderboard", HttpStatusCode.NotFound);

        var ownerBoard = await api.Client(owner).GetAsync<QuizLeaderboardResponse>($"/api/quizzes/{quiz.Id}/leaderboard");
        Assert.Equal(quiz.Id, ownerBoard.QuizId);

        var adminBoard = await api.Client(admin).GetAsync<QuizLeaderboardResponse>($"/api/quizzes/{quiz.Id}/leaderboard");
        Assert.Equal(quiz.Id, adminBoard.QuizId);

        await using var otherConnection = await HubClient.ConnectAsync(api, other);
        await (await otherConnection.PostAsync($"/api/quizzes/{quiz.Id}/leaderboard/subscription"))
            .ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Theory]
    [InlineData("none")]
    [InlineData("unknown")]
    [InlineData("otherUser")]
    public async Task Subscribe_WithoutOwnedConnection_ReturnsBadRequest(string mode)
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var caller = await api.CreateUserAsync("caller");
        var other = await api.CreateUserAsync("other");
        await using var otherConnection = await HubClient.ConnectAsync(api, other);

        using var client = api.Client(caller);
        if (mode == "unknown")
        {
            client.DefaultRequestHeaders.Add("Ws-Connection-Id", Guid.NewGuid().ToString("N"));
        }
        else if (mode == "otherUser")
        {
            client.DefaultRequestHeaders.Add("Ws-Connection-Id", otherConnection.Connection.ConnectionId!);
        }

        var response = await client.PostAsync($"/api/quizzes/{quiz.Id}/leaderboard/subscription", null);
        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task UpdateJob_WhenRealtimePushFails_StillUpdatesRedisAndCompletes()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 2);
        var rankedUser = await api.CreateUserAsync();
        await SubmitAsync(api.Client(rankedUser), quiz, correct: 2, timeTaken: 15);

        await using var viewer = await HubClient.ConnectAsync(api, await api.CreateUserAsync("viewer"));
        await (await viewer.PostAsync($"/api/quizzes/{quiz.Id}/leaderboard/subscription"))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        var failingWebSocket = new FailingWebSocketService();
        await using var app = api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("Database:MigrateOnStartup", "false");
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IWebSocketService>();
                services.AddSingleton<IWebSocketService>(failingWebSocket);
            });
        });

        using var scope = app.Services.CreateScope();
        var job = scope.ServiceProvider.GetRequiredService<UpdateQuizLeaderboardJob>();
        await job.ExecuteAsync(quiz.Id, rankedUser.Id, CancellationToken.None);

        Assert.Equal(1, failingWebSocket.Attempts);
        var leaderboard = await api.Client(rankedUser).GetAsync<QuizLeaderboardResponse>($"/api/quizzes/{quiz.Id}/leaderboard");
        Assert.Single(leaderboard.Entries);
        Assert.Equal(rankedUser.Id, leaderboard.Entries[0].UserId);
    }

    [Fact]
    public async Task UpdateJob_WhenRedisFails_ThrowsSoHangfireRetries()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 2);
        var rankedUser = await api.CreateUserAsync();
        await SubmitAsync(api.Client(rankedUser), quiz, correct: 1, timeTaken: 10);

        await using var app = api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("Database:MigrateOnStartup", "false");
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<ILeaderboardStore>();
                services.AddSingleton<ILeaderboardStore>(new FailingLeaderboardStore());
            });
        });

        using var scope = app.Services.CreateScope();
        var job = scope.ServiceProvider.GetRequiredService<UpdateQuizLeaderboardJob>();
        await Assert.ThrowsAsync<RedisConnectionException>(() =>
            job.ExecuteAsync(quiz.Id, rankedUser.Id, CancellationToken.None));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(101)]
    public async Task GetLeaderboard_InvalidTop_ReturnsValidationProblem(int top)
    {
        var user = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(user);

        var response = await api.Client(user).GetAsync($"/api/quizzes/{quiz.Id}/leaderboard?top={top}");
        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]);
    }

    private sealed class FailingWebSocketService : IWebSocketService
    {
        public int Attempts { get; private set; }

        public Task SendAsync<T>(string connectionId, WebSocketMessage<T> message, CancellationToken cancellationToken = default)
        {
            Attempts++;
            throw new InvalidOperationException("Simulated SignalR send failure");
        }

        public Task SendAsync<T>(IEnumerable<string> connectionIds, WebSocketMessage<T> message, CancellationToken cancellationToken = default)
        {
            Attempts++;
            throw new InvalidOperationException("Simulated SignalR send failure");
        }
    }

    private sealed class FailingLeaderboardStore : ILeaderboardStore
    {
        private static Exception Fail() => new RedisConnectionException(ConnectionFailureType.UnableToConnect, "Simulated Redis outage");

        public Task<bool> AddIfBetterAsync(int quizId, int userId, double score, CancellationToken cancellationToken) => throw Fail();
        public Task<IReadOnlyList<LeaderboardScoreEntry>> GetTopAsync(int quizId, int count, CancellationToken cancellationToken) => throw Fail();
        public Task<LeaderboardSnapshot?> GetSnapshotAsync(int quizId, int top, int userId, CancellationToken cancellationToken) => throw Fail();
        public Task<int> GetTotalCountAsync(int quizId, CancellationToken cancellationToken) => throw Fail();
        public Task<bool> ExistsAsync(int quizId, CancellationToken cancellationToken) => throw Fail();
        public Task ReplaceAsync(int quizId, IReadOnlyCollection<LeaderboardScoreEntry> entries, CancellationToken cancellationToken) => throw Fail();
        public Task<IAsyncDisposable?> TryAcquireRebuildLockAsync(int quizId, TimeSpan ttl, CancellationToken cancellationToken) => throw Fail();
    }

    #endregion
}
