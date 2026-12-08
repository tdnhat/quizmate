using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.SignalR;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class QuizSessionTests(QuizMateApiFactory api)
{
    private async Task<(TestUser Host, JsonNode Quiz, JsonNode Session)> CreateSessionAsync(int questionCount = 1)
    {
        var host = await api.CreateUserAsync("host");
        var quiz = await api.CreateQuizAsync(host, questionCount);
        var response = await api.Client(host).PostAsJsonAsync("/api/quiz-sessions", new { quizId = quiz.Str("id") });
        return (host, quiz, await response.ShouldHaveStatus(HttpStatusCode.Created));
    }

    #region REST

    [Fact]
    public async Task Create_ReturnsWaitingSessionWithJoinCode()
    {
        var (host, quiz, session) = await CreateSessionAsync();

        Assert.Equal("Waiting", session.Str("status"));
        Assert.Equal(quiz.Str("id"), session.Str("quizId"));
        Assert.Equal(host.Id, session.Str("hostId"));
        Assert.False(string.IsNullOrEmpty(session.Str("joinCode")));
    }

    [Fact]
    public async Task GetByIdAndJoinCode_ReturnTheSession()
    {
        var (_, _, session) = await CreateSessionAsync();
        var participant = api.Client(await api.CreateUserAsync());

        Assert.Equal(session.Str("id"), (await participant.GetJsonAsync($"/api/quiz-sessions/{session.Str("id")}")).Str("id"));
        Assert.Equal(session.Str("id"), (await participant.GetJsonAsync($"/api/quiz-sessions/join/{session.Str("joinCode")}")).Str("id"));
    }

    [Fact]
    public async Task Results_Outsider_ReturnsForbidden()
    {
        var (_, _, session) = await CreateSessionAsync();

        await api.Client(await api.CreateUserAsync()).GetJsonAsync($"/api/quiz-sessions/{session.Str("id")}/results", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task End_NonHostForbidden_HostSucceeds()
    {
        var (host, _, session) = await CreateSessionAsync();
        var url = $"/api/quiz-sessions/{session.Str("id")}";

        await (await api.Client(await api.CreateUserAsync()).DeleteAsync(url)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await api.Client(host).DeleteAsync(url)).ShouldHaveStatus(HttpStatusCode.NoContent);

        Assert.NotNull((await api.Client(host).GetJsonAsync(url))["endedAt"]?.GetValue<DateTime?>());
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
        var sessionId = session.Str("id");
        var participantUser = await api.CreateUserAsync("player");
        var correctAnswerId = (await api.Client().GetJsonAsync($"/api/quizzes/{quiz.Str("id")}"))["questions"]![0]!["answers"]!
            .AsArray().First(a => a!["isCorrect"]!.GetValue<bool>())!.Str("id");

        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var player = await HubClient.ConnectAsync(api, participantUser);

        await host.InvokeAsync("JoinSession", sessionId);
        await host.NextAsync("participantJoined");
        await player.InvokeAsync("JoinSession", sessionId);
        var joined = (await host.NextAsync("participantJoined"))[0];
        Assert.Equal(participantUser.Id, joined.GetProperty("userId").GetString());

        await host.InvokeAsync("StartSession", sessionId);
        await player.NextAsync("sessionStarted");
        var state = await player.NextAsync("sessionStateChanged");
        Assert.Equal("Active", state[0].GetString());

        await host.InvokeAsync("NextQuestion", sessionId);
        var question = (await player.NextAsync("newQuestion"))[0];
        var questionId = question.GetProperty("questionId").GetString();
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
        Assert.Equal(participantUser.Id, score.GetProperty("userId").GetString());

        var duplicate = await Assert.ThrowsAsync<HubException>(() =>
            player.InvokeAsync("SubmitAnswer", sessionId, questionId, correctAnswerId, 3));
        Assert.Contains("already answered", duplicate.Message);

        var results = await api.Client(hostUser).GetJsonAsync($"/api/quiz-sessions/{sessionId}/results");
        Assert.Equal(sessionId, results.Str("id"));
    }

    [Fact]
    public async Task StartSession_NonHost_IsRejected()
    {
        var (_, _, session) = await CreateSessionAsync();
        await using var player = await HubClient.ConnectAsync(api, await api.CreateUserAsync("player"));
        await player.InvokeAsync("JoinSession", session.Str("id"));

        var error = await Assert.ThrowsAsync<HubException>(() => player.InvokeAsync("StartSession", session.Str("id")));

        Assert.Contains("Only the host", error.Message);
    }

    [Fact]
    public async Task SubmitAnswer_NegativeTimeTaken_GetsNoExtraBonus()
    {
        var (hostUser, quiz, session) = await CreateSessionAsync(questionCount: 1);
        var sessionId = session.Str("id");
        var correctAnswerId = (await api.Client().GetJsonAsync($"/api/quizzes/{quiz.Str("id")}"))["questions"]![0]!["answers"]!
            .AsArray().First(a => a!["isCorrect"]!.GetValue<bool>())!.Str("id");
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var player = await HubClient.ConnectAsync(api, await api.CreateUserAsync("player"));
        await player.InvokeAsync("JoinSession", sessionId);
        await host.InvokeAsync("StartSession", sessionId);
        await host.InvokeAsync("NextQuestion", sessionId);
        var questionId = (await player.NextAsync("newQuestion"))[0].GetProperty("questionId").GetString();

        await player.InvokeAsync("SubmitAnswer", sessionId, questionId, correctAnswerId, -100000);

        var result = (await player.NextAsync("answerResult"))[0];
        // 1 point question: base 1 + at most 50% bonus (rounded) => never more than 2.
        Assert.InRange(result.GetProperty("points").GetInt32(), 1, 2);
    }

    [Fact]
    public async Task Connect_Anonymous_IsRejected()
    {
        await Assert.ThrowsAnyAsync<Exception>(() => HubClient.ConnectAsync(api, user: null));
    }

    #endregion

    #region Known issues (assert today's behaviour; flip when fixed in the refactor)

    [Fact]
    public async Task LiveSession_QuizEnded_PayloadCycleDropsConnection_KnownIssue()
    {
        // quizEnded sends the tracked QuizSession entity; System.Text.Json hits the
        // Quiz.AppUser.CreatedQuizzes cycle and the server closes the connection.
        var (hostUser, _, session) = await CreateSessionAsync(questionCount: 1);
        var sessionId = session.Str("id");
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await host.InvokeAsync("JoinSession", sessionId);
        await host.InvokeAsync("StartSession", sessionId);
        await host.InvokeAsync("NextQuestion", sessionId);
        await host.NextAsync("newQuestion");

        var error = await Assert.ThrowsAsync<HubException>(() => host.InvokeAsync("NextQuestion", sessionId));

        Assert.Contains("closed the connection", error.Message);
        Assert.Equal("Completed", (await api.Client(hostUser).GetJsonAsync($"/api/quiz-sessions/{sessionId}")).Str("status"));
    }

    [Fact]
    public async Task MySessions_HostWithSessions_Fails_KnownIssue()
    {
        // GetSessionsByHostIdAsync does not Include(Quiz), so the projection throws NullReferenceException.
        var (host, _, _) = await CreateSessionAsync();

        await Assert.ThrowsAnyAsync<Exception>(() => api.Client(host).GetAsync("/api/quiz-sessions/my-sessions"));
    }

    [Fact]
    public async Task End_ViaRest_LeavesStatusJoinable_KnownIssue()
    {
        // EndSessionAsync only sets EndedAt; the hub's EndSession sets Status = "Completed".
        var (host, _, session) = await CreateSessionAsync();
        await (await api.Client(host).DeleteAsync($"/api/quiz-sessions/{session.Str("id")}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        var joinable = await api.Client(host).GetJsonAsync($"/api/quiz-sessions/join/{session.Str("joinCode")}");

        Assert.Equal("Waiting", joinable.Str("status"));
    }

    #endregion
}
