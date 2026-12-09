using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using QuizMate.Application.QuizSessions.Jobs;
using QuizMate.Domain.Entities;
using QuizMate.Infrastructure.Data;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class QuizSessionTests(QuizMateApiFactory api)
{
    private async Task<(TestUser Host, JsonNode Quiz, JsonNode Session)> CreateSessionAsync(int questionCount = 1)
    {
        var host = await api.CreateUserAsync("host");
        var quiz = await api.CreateQuizJsonAsync(host, questionCount);
        var response = await api.Client(host).PostAsJsonAsync("/api/quiz-sessions", new { quizId = quiz.Int("id") });
        return (host, quiz, await response.ShouldHaveStatus(HttpStatusCode.Created));
    }

    #region REST

    [Fact]
    public async Task Create_ReturnsWaitingSessionWithJoinCode()
    {
        var (host, quiz, session) = await CreateSessionAsync();

        Assert.Equal("Waiting", session.Str("status"));
        Assert.Equal(quiz.Int("id"), session.Int("quizId"));
        Assert.Equal(host.Id, session.Int("hostId"));
        Assert.False(string.IsNullOrEmpty(session.Str("joinCode")));
    }

    [Fact]
    public async Task GetByIdAndJoinCode_ReturnTheSession()
    {
        var (_, _, session) = await CreateSessionAsync();
        var participant = api.Client(await api.CreateUserAsync());

        Assert.Equal(session.Int("id"), (await participant.GetJsonAsync($"/api/quiz-sessions/{session.Int("id")}")).Int("id"));
        Assert.Equal(session.Int("id"), (await participant.GetJsonAsync($"/api/quiz-sessions/join/{session.Str("joinCode")}")).Int("id"));
    }

    [Fact]
    public async Task Results_Outsider_ReturnsForbidden()
    {
        var (_, _, session) = await CreateSessionAsync();

        await api.Client(await api.CreateUserAsync()).GetJsonAsync($"/api/quiz-sessions/{session.Int("id")}/results", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task End_NonHostForbidden_HostSucceeds()
    {
        var (host, _, session) = await CreateSessionAsync();
        var url = $"/api/quiz-sessions/{session.Int("id")}";

        await (await api.Client(await api.CreateUserAsync()).DeleteAsync(url)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await api.Client(host).DeleteAsync(url)).ShouldHaveStatus(HttpStatusCode.NoContent);

        var ended = await api.Client(host).GetJsonAsync(url);
        Assert.Equal("Completed", ended.Str("status"));
        Assert.NotNull(ended["endedAt"]?.GetValue<DateTime?>());
        await api.Client(host).GetJsonAsync($"/api/quiz-sessions/join/{session.Str("joinCode")}", HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task MySessions_ReturnsHostedSessionsWithQuizTitle()
    {
        var (host, quiz, session) = await CreateSessionAsync();

        var sessions = (await api.Client(host).GetJsonAsync("/api/quiz-sessions/my-sessions")).AsArray();

        var mine = Assert.Single(sessions);
        Assert.Equal(session.Int("id"), mine!.Int("id"));
        Assert.Equal(quiz.Str("title"), mine.Str("quizTitle"));
        Assert.Equal(0, mine["participantCount"]!.GetValue<int>());
    }

    [Fact]
    public async Task UnknownSession_ReturnsNotFound()
    {
        var client = api.Client(await api.CreateUserAsync());

        await (await client.PostAsJsonAsync("/api/quiz-sessions", new { quizId = int.MaxValue })).ShouldHaveStatus(HttpStatusCode.NotFound);
        await client.GetJsonAsync($"/api/quiz-sessions/{int.MaxValue}", HttpStatusCode.NotFound);
        await client.GetJsonAsync($"/api/quiz-sessions/{int.MaxValue}/results", HttpStatusCode.NotFound);
        await (await client.DeleteAsync($"/api/quiz-sessions/{int.MaxValue}")).ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Create_Anonymous_ReturnsUnauthorized()
    {
        var response = await api.Client().PostAsJsonAsync("/api/quiz-sessions", new { quizId = "x" });

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    #endregion

    #region SignalR hub

    [Fact]
    public async Task LiveSession_FullFlow_HostAndParticipantReceiveEvents()
    {
        var (hostUser, quiz, session) = await CreateSessionAsync(questionCount: 1);
        var sessionId = session.Int("id");
        var participantUser = await api.CreateUserAsync("player");
        var correctAnswerId = quiz["questions"]![0]!["answers"]!
            .AsArray().First(a => a!["isCorrect"]!.GetValue<bool>())!.Int("id");

        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var player = await HubClient.ConnectAsync(api, participantUser);

        await host.InvokeAsync("JoinSession", sessionId);
        await host.NextAsync("participantJoined");
        await player.InvokeAsync("JoinSession", sessionId);
        var joined = (await host.NextAsync("participantJoined"))[0];
        Assert.Equal(participantUser.Id, joined.GetProperty("userId").GetInt32());

        await host.InvokeAsync("StartSession", sessionId);
        await player.NextAsync("sessionStarted");
        var state = await player.NextAsync("sessionStateChanged");
        Assert.Equal("Active", state[0].GetString());

        await host.InvokeAsync("NextQuestion", sessionId);
        var question = (await player.NextAsync("newQuestion"))[0];
        var questionId = question.GetProperty("questionId").GetInt32();
        Assert.Equal(0, question.GetProperty("questionIndex").GetInt32());
        foreach (var answer in question.GetProperty("answers").EnumerateArray())
        {
            Assert.False(answer.TryGetProperty("isCorrect", out _), "Live questions must not reveal the correct answer");
        }

        await player.InvokeAsync("SubmitAnswer", sessionId, questionId, correctAnswerId, 3);
        var result = (await player.NextAsync("answerResult"))[0];
        Assert.True(result.GetProperty("isCorrect").GetBoolean());
        Assert.True(result.GetProperty("newScore").GetInt32() >= 1);
        var score = (await host.NextAsync("scoreUpdate"))[0];
        Assert.Equal(participantUser.Id, score.GetProperty("userId").GetInt32());

        var duplicate = await Assert.ThrowsAsync<HubException>(() =>
            player.InvokeAsync("SubmitAnswer", sessionId, questionId, correctAnswerId, 3));
        Assert.Contains("already answered", duplicate.Message);

        await host.InvokeAsync("NextQuestion", sessionId);
        foreach (var client in new[] { host, player })
        {
            var ended = (await client.NextAsync("quizEnded"))[0];
            Assert.Equal(sessionId, ended.GetProperty("sessionId").GetInt32());
            Assert.Equal("Completed", ended.GetProperty("status").GetString());
            Assert.Equal(quiz.Str("title"), ended.GetProperty("quizTitle").GetString());
            Assert.Equal(1, ended.GetProperty("totalParticipants").GetInt32());
            var top = ended.GetProperty("topParticipants")[0];
            Assert.Equal(participantUser.Id, top.GetProperty("userId").GetInt32());
            Assert.Equal(participantUser.UserName, top.GetProperty("username").GetString());
            Assert.Equal(1, top.GetProperty("rank").GetInt32());
            Assert.Equal(score.GetProperty("score").GetInt32(), top.GetProperty("score").GetInt32());
        }

        var results = await api.Client(hostUser).GetJsonAsync($"/api/quiz-sessions/{sessionId}/results");
        Assert.Equal(sessionId, results.Int("id"));
        Assert.Equal(participantUser.Id, results["participants"]![0]!.Int("userId"));
    }

    [Fact]
    public async Task SubmitAnswer_ConcurrentSubmissions_OnlyOneAnswerAndScoreAreSaved()
    {
        var (hostUser, quiz, session) = await CreateSessionAsync();
        var sessionId = session.Int("id");
        var playerUser = await api.CreateUserAsync("player");
        var question = quiz["questions"]![0]!;
        var questionId = question.Int("id");
        var answerId = question["answers"]!.AsArray().First(a => a!["isCorrect"]!.GetValue<bool>())!.Int("id");

        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var player = await HubClient.ConnectAsync(api, playerUser);
        await using var secondConnection = await HubClient.ConnectAsync(api, playerUser);
        await host.InvokeAsync("JoinSession", sessionId);
        await player.InvokeAsync("JoinSession", sessionId);
        await secondConnection.InvokeAsync("JoinSession", sessionId);
        await host.InvokeAsync("StartSession", sessionId);
        await host.InvokeAsync("NextQuestion", sessionId);

        // SignalR serializes invocations per connection, so submit from two connections for the same participant.
        var outcomes = await Task.WhenAll(
            Record.ExceptionAsync(() => player.InvokeAsync("SubmitAnswer", sessionId, questionId, answerId, 30)),
            Record.ExceptionAsync(() => secondConnection.InvokeAsync("SubmitAnswer", sessionId, questionId, answerId, 30)));

        Assert.Single(outcomes, error => error == null);
        var rejected = Assert.IsType<HubException>(Assert.Single(outcomes.OfType<Exception>()));
        Assert.Contains("already answered", rejected.Message);
        var score = (await host.NextAsync("scoreUpdate"))[0];
        Assert.Equal(playerUser.Id, score.GetProperty("userId").GetInt32());
        Assert.Equal(1, score.GetProperty("score").GetInt32());

        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var participant = await db.QuizSessionParticipants.SingleAsync(p => p.QuizSessionId == sessionId && p.UserId == playerUser.Id);
        var persistedAnswer = Assert.Single(await db.QuizSessionAnswers
            .Where(a => a.QuizSessionId == sessionId && a.ParticipantId == participant.Id && a.QuestionId == questionId)
            .ToListAsync());
        Assert.Equal(1, persistedAnswer.PointsEarned);
        Assert.Equal(persistedAnswer.PointsEarned, participant.Score);
    }

    [Fact]
    public async Task EndSession_ViaHub_SendsResultsAndCompletesSession()
    {
        var (hostUser, _, session) = await CreateSessionAsync(questionCount: 2);
        var sessionId = session.Int("id");
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await host.InvokeAsync("JoinSession", sessionId);
        await host.InvokeAsync("StartSession", sessionId);

        await host.InvokeAsync("EndSession", sessionId);

        var ended = (await host.NextAsync("quizEnded"))[0];
        Assert.Equal(sessionId, ended.GetProperty("id").GetInt32());
        Assert.Equal(0, ended.GetProperty("totalParticipants").GetInt32());
        Assert.Equal("Completed", (await api.Client(hostUser).GetJsonAsync($"/api/quiz-sessions/{sessionId}")).Str("status"));
    }

    [Fact]
    public async Task Disconnect_ThenRejoin_ReportsLeavingAndReactivatesThePlayer()
    {
        var (hostUser, _, session) = await CreateSessionAsync();
        var sessionId = session.Int("id");
        var playerUser = await api.CreateUserAsync("player");
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await host.InvokeAsync("JoinSession", sessionId);
        await host.NextAsync("participantJoined");

        await using (var player = await HubClient.ConnectAsync(api, playerUser))
        {
            await player.InvokeAsync("JoinSession", sessionId);
            await host.NextAsync("participantJoined");
        }

        var left = (await host.NextAsync("participantLeft"))[0];
        Assert.Equal(playerUser.Id, left.GetProperty("userId").GetInt32());
        Assert.Equal(JsonValueKind.String, left.GetProperty("leftAt").ValueKind);
        var afterLeaving = await api.Client(hostUser).GetJsonAsync($"/api/quiz-sessions/{sessionId}");
        Assert.DoesNotContain(playerUser.Id, afterLeaving["participants"]!.AsArray().Select(p => p!.Int("userId")));

        await using var rejoined = await HubClient.ConnectAsync(api, playerUser);
        await rejoined.InvokeAsync("JoinSession", sessionId);
        Assert.True((await host.NextAsync("participantJoined"))[0].GetProperty("isActive").GetBoolean());
        var afterRejoining = await api.Client(hostUser).GetJsonAsync($"/api/quiz-sessions/{sessionId}");
        Assert.Contains(playerUser.Id, afterRejoining["participants"]!.AsArray().Select(p => p!.Int("userId")));
    }

    [Fact]
    public async Task StartSession_NonHost_IsRejected()
    {
        var (_, _, session) = await CreateSessionAsync();
        await using var player = await HubClient.ConnectAsync(api, await api.CreateUserAsync("player"));
        await player.InvokeAsync("JoinSession", session.Int("id"));

        var error = await Assert.ThrowsAsync<HubException>(() => player.InvokeAsync("StartSession", session.Int("id")));

        Assert.Contains("Only the host", error.Message);
    }

    [Fact]
    public async Task SubmitAnswer_NegativeTimeTaken_GetsNoExtraBonus()
    {
        var (hostUser, quiz, session) = await CreateSessionAsync(questionCount: 1);
        var sessionId = session.Int("id");
        var correctAnswerId = quiz["questions"]![0]!["answers"]!
            .AsArray().First(a => a!["isCorrect"]!.GetValue<bool>())!.Int("id");
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var player = await HubClient.ConnectAsync(api, await api.CreateUserAsync("player"));
        await player.InvokeAsync("JoinSession", sessionId);
        await host.InvokeAsync("StartSession", sessionId);
        await host.InvokeAsync("NextQuestion", sessionId);
        var questionId = (await player.NextAsync("newQuestion"))[0].GetProperty("questionId").GetInt32();

        await player.InvokeAsync("SubmitAnswer", sessionId, questionId, correctAnswerId, -100000);

        var result = (await player.NextAsync("answerResult"))[0];
        // 1 point question: base 1 + at most 50% bonus (rounded) => never more than 2.
        Assert.InRange(result.GetProperty("points").GetInt32(), 1, 2);
    }

    [Fact]
    public async Task Join_PrivateQuizRequiresCodeForNewParticipants()
    {
        var host = await api.CreateUserAsync("host");
        var quiz = await api.CreateQuizJsonAsync(host, isPublic: false);
        var player = await api.CreateUserAsync("player");
        var request = new { quizId = quiz.Int("id") };
        await (await api.Client(player).PostAsJsonAsync("/api/quiz-sessions", request)).ShouldHaveStatus(HttpStatusCode.NotFound);

        var session = await (await api.Client(host).PostAsJsonAsync("/api/quiz-sessions", request)).ShouldHaveStatus(HttpStatusCode.Created);
        var sessionId = session.Int("id");
        await api.Client(player).GetJsonAsync($"/api/quiz-sessions/{sessionId}", HttpStatusCode.NotFound);
        var invitation = await api.Client(player).GetJsonAsync($"/api/quiz-sessions/join/{session.Str("joinCode")}");
        Assert.Equal(sessionId, invitation.Int("id"));

        await using var connection = await HubClient.ConnectAsync(api, player);
        await Assert.ThrowsAsync<HubException>(() => connection.InvokeAsync("JoinSession", sessionId));
        await Assert.ThrowsAsync<HubException>(() => connection.InvokeAsync("JoinSessionWithCode", sessionId, "invalid"));
        await connection.InvokeAsync("JoinSessionWithCode", sessionId, session.Str("joinCode"));
        Assert.Equal(sessionId, (await api.Client(player).GetJsonAsync($"/api/quiz-sessions/{sessionId}")).Int("id"));
    }

    [Fact]
    public async Task Connect_Anonymous_IsRejected()
    {
        await Assert.ThrowsAnyAsync<Exception>(() => HubClient.ConnectAsync(api, user: null));
    }

    #endregion

    #region Background jobs

    [Fact]
    public async Task CleanAbandonedSessions_CompletesOnlyStaleWaitingAndActiveSessions()
    {
        var (host, _, staleWaiting) = await CreateSessionAsync();
        var (_, _, staleActive) = await CreateSessionAsync();
        var (_, _, recentActive) = await CreateSessionAsync();
        var (_, _, recentWaiting) = await CreateSessionAsync();
        var now = DateTime.UtcNow;

        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await MoveSessionAsync(staleWaiting, QuizSession.Waiting,
            createdAt: now - CleanAbandonedQuizSessionsJob.WaitingTimeout - TimeSpan.FromMinutes(1), startedAt: null);
        await MoveSessionAsync(staleActive, QuizSession.Active,
            createdAt: now.AddDays(-1), startedAt: now - CleanAbandonedQuizSessionsJob.ActiveTimeout - TimeSpan.FromMinutes(1));
        await MoveSessionAsync(recentActive, QuizSession.Active,
            createdAt: now.AddDays(-1), startedAt: now - CleanAbandonedQuizSessionsJob.ActiveTimeout + TimeSpan.FromMinutes(5));

        await scope.ServiceProvider.GetRequiredService<CleanAbandonedQuizSessionsJob>().ExecuteAsync(CancellationToken.None);

        var ids = new[] { staleWaiting, staleActive, recentActive, recentWaiting }.Select(session => session.Int("id")).ToList();
        var sessions = await db.QuizSessions.AsNoTracking()
            .Where(s => ids.Contains(s.Id))
            .ToDictionaryAsync(s => s.Id);
        Assert.Equal(QuizSession.Completed, sessions[staleWaiting.Int("id")].Status);
        Assert.NotNull(sessions[staleWaiting.Int("id")].EndedAt);
        Assert.Equal(QuizSession.Completed, sessions[staleActive.Int("id")].Status);
        Assert.Equal(QuizSession.Active, sessions[recentActive.Int("id")].Status);
        Assert.Equal(QuizSession.Waiting, sessions[recentWaiting.Int("id")].Status);
        await api.Client(host).GetJsonAsync($"/api/quiz-sessions/join/{staleWaiting.Str("joinCode")}", HttpStatusCode.BadRequest);

        Task<int> MoveSessionAsync(JsonNode session, string status, DateTime createdAt, DateTime? startedAt)
        {
            var id = session.Int("id");
            return db.QuizSessions.Where(s => s.Id == id).ExecuteUpdateAsync(setters => setters
                .SetProperty(s => s.Status, status)
                .SetProperty(s => s.CreatedAt, createdAt)
                .SetProperty(s => s.StartedAt, startedAt));
        }
    }

    #endregion
}
