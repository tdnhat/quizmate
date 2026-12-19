using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Application.Analytics.Jobs;
using QuizMate.Application.QuizSessions.Jobs;
using QuizMate.Contracts.Analytics.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Application.QuizSessions.Policies;
using QuizMate.Contracts.QuizSessions.Requests;
using QuizMate.Contracts.QuizSessions.Responses;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.Realtime.WebSockets;
using QuizMate.Domain.Common;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Infrastructure.Data;
using QuizMate.IntegrationTests.Infrastructure;
using QuizMate.Domain.Enums;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class QuizSessionTests(QuizMateApiFactory api)
{
    private async Task<(TestUser Host, QuizResponse Quiz, QuizSessionDetailsResponse Session)> CreateSessionAsync(int questionCount = 1)
    {
        var host = await api.CreateUserAsync("host");
        var quiz = await api.CreateQuizAsync(host, questionCount);
        var client = api.Client(host);
        var session = await CreateSessionAsync(client, new CreateQuizSessionRequest { QuizId = quiz.Id });
        return (host, quiz, session);
    }

    private static async Task<QuizSessionDetailsResponse> CreateSessionAsync(HttpClient client, CreateQuizSessionRequest request)
    {
        var response = await client.PostAsJsonAsync("/api/quiz-sessions", request);
        var sessionId = (await response.ShouldHaveStatus(HttpStatusCode.Created)).GetValue<int>();
        var url = $"/api/quiz-sessions/{sessionId}";
        Assert.Equal(url, response.Headers.Location?.AbsolutePath);
        return await client.GetAsync<QuizSessionDetailsResponse>(url);
    }

    #region REST

    [Fact]
    public async Task Create_ReturnsIdAndReadsWaitingSessionWithJoinCode()
    {
        var (host, quiz, session) = await CreateSessionAsync();

        Assert.Equal("Waiting", session.Status);
        Assert.Equal(quiz.Id, session.QuizId);
        Assert.Equal(host.Id, session.HostId);
        Assert.False(string.IsNullOrEmpty(session.JoinCode));
    }

    [Fact]
    public async Task GetByIdAndJoinCode_ReturnTheSession()
    {
        var (_, _, session) = await CreateSessionAsync();
        var participant = api.Client(await api.CreateUserAsync());

        Assert.Equal(session.Id, (await participant.GetAsync<QuizSessionDetailsResponse>($"/api/quiz-sessions/{session.Id}")).Id);
        Assert.Equal(session.Id, (await participant.GetAsync<QuizSessionJoinResponse>($"/api/quiz-sessions/by-join-code/{session.JoinCode}")).Id);
    }

    [Fact]
    public async Task Results_Outsider_ReturnsForbidden()
    {
        var (_, _, session) = await CreateSessionAsync();

        await api.Client(await api.CreateUserAsync()).GetJsonAsync($"/api/quiz-sessions/{session.Id}/results", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Close_NonHostForbidden_HostSucceeds()
    {
        var (host, _, session) = await CreateSessionAsync();
        var url = $"/api/quiz-sessions/{session.Id}";

        await (await api.Client(await api.CreateUserAsync()).PostAsync($"{url}/close", null)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await api.Client(host).PostAsync($"{url}/close", null)).ShouldHaveStatus(HttpStatusCode.NoContent);

        var ended = await api.Client(host).GetAsync<QuizSessionDetailsResponse>(url);
        Assert.Equal("Completed", ended.Status);
        Assert.NotNull(ended.EndedAt);
        await api.Client(host).GetJsonAsync($"/api/quiz-sessions/by-join-code/{session.JoinCode}", HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task MySessions_ReturnsHostedSessionsWithQuizTitle()
    {
        var (host, quiz, session) = await CreateSessionAsync();

        var sessions = await api.Client(host).GetAsync<List<HostedQuizSessionResponse>>("/api/quiz-sessions/mine");

        var mine = Assert.Single(sessions);
        Assert.Equal(session.Id, mine.Id);
        Assert.Equal(quiz.Title, mine.QuizTitle);
        Assert.Equal(0, mine.ParticipantCount);
    }

    [Fact]
    public async Task UnknownSession_ReturnsNotFound()
    {
        var client = api.Client(await api.CreateUserAsync());

        await (await client.PostAsJsonAsync("/api/quiz-sessions", new { quizId = int.MaxValue })).ShouldHaveStatus(HttpStatusCode.NotFound);
        await client.GetJsonAsync($"/api/quiz-sessions/{int.MaxValue}", HttpStatusCode.NotFound);
        await client.GetJsonAsync($"/api/quiz-sessions/{int.MaxValue}/results", HttpStatusCode.NotFound);
        await (await client.PostAsync($"/api/quiz-sessions/{int.MaxValue}/close", null)).ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Create_Anonymous_ReturnsUnauthorized()
    {
        var response = await api.Client().PostAsJsonAsync("/api/quiz-sessions", new { quizId = "x" });

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Save_SessionChangedSinceItWasRead_ThrowsConcurrencyConflict()
    {
        var (host, _, session) = await CreateSessionAsync();
        var sessionId = session.Id;

        using var stale = api.Services.CreateScope();
        var staleContext = stale.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var staleSession = await staleContext.QuizSessions.SingleAsync(s => s.Id == sessionId);

        // Another request changes the row after this scope read it
        await (await api.Client(host).PostAsync($"/api/quiz-sessions/{sessionId}/end", null)).ShouldHaveStatus(HttpStatusCode.NoContent);

        staleSession.Close(host.Id, DateTime.UtcNow);
        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => staleContext.SaveChangesAsync());
    }

    #endregion

    #region Realtime

    private static string Live(int sessionId, string action = "") => $"/api/quiz-sessions/{sessionId}{action}";

    private static async Task<JoinQuizSessionResponse> JoinAsync(HubClient client, int sessionId, string? joinCode = null) =>
        await (await client.PostAsync(Live(sessionId, "/join"), new { joinCode })).ShouldHaveStatus<JoinQuizSessionResponse>(HttpStatusCode.OK);

    private static Task<HttpResponseMessage> SubmitAsync(HubClient client, int sessionId, int questionId, int answerId, int? timeTaken) =>
        client.PostAsync(Live(sessionId, "/answers"), new { questionId, answerId, timeTaken });

    private static async Task ControlAsync(HubClient client, int sessionId, string action, HttpStatusCode expected = HttpStatusCode.NoContent) =>
        await (await client.PostAsync(Live(sessionId, action))).ShouldHaveStatus(expected);

    [Fact]
    public async Task CompletedSession_RetriedAnalyticsJob_RecordsOneMistake()
    {
        var (teacher, quiz, session) = await CreateSessionAsync();
        var student = await api.CreateUserAsync("participant");
        var question = Assert.Single(await api.GetPublishedQuestionsAsync(quiz));
        var wrong = question.Answers.First(answer => !answer.IsCorrect);
        await using var host = await HubClient.ConnectAsync(api, teacher);
        await using var player = await HubClient.ConnectAsync(api, student);
        await JoinAsync(host, session.Id);
        await JoinAsync(player, session.Id);
        await ControlAsync(host, session.Id, "/start");
        await ControlAsync(host, session.Id, "/advance-question");
        await (await SubmitAsync(player, session.Id, question.Id, wrong.Id, 3)).ShouldHaveStatus(HttpStatusCode.OK);
        await ControlAsync(host, session.Id, "/advance-question");

        var client = api.Client(student);
        const string url = "/api/analytics/skill-map/mine";
        Assert.True((await client.GetAsync<StudentSkillMapResponse>(url)).HasPendingAnalytics);
        for (var attempt = 0; attempt < 2; attempt++)
        {
            using var scope = api.Services.CreateScope();
            await scope.ServiceProvider.GetRequiredService<UpdateStudentAnalyticsFromSessionJob>()
                .ExecuteAsync(session.Id, CancellationToken.None);
        }

        var skills = await client.GetAsync<StudentSkillMapResponse>(url);
        Assert.True(skills.HasAttempts);
        Assert.False(skills.HasPendingAnalytics);
        var mistakes = await client.GetAsync<PagingResult<MistakeEntryResponse>>("/api/analytics/mistakes/mine");
        Assert.Equal(1, Assert.Single(mistakes.Items).WrongCount);
    }

    [Fact]
    public async Task LiveSession_FullFlow_HostAndParticipantReceiveMessages()
    {
        var (hostUser, quiz, session) = await CreateSessionAsync(questionCount: 1);
        var sessionId = session.Id;
        var participantUser = await api.CreateUserAsync("participant");
        var correctAnswerId = (await api.GetPublishedQuestionsAsync(quiz))[0].Answers.First(answer => answer.IsCorrect).Id;

        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var participantClient = await HubClient.ConnectAsync(api, participantUser);

        await JoinAsync(host, sessionId);
        await host.NextAsync(WebSocketEnum.MessageContentType.QuizSessionParticipantJoined);
        var joinResponse = await JoinAsync(participantClient, sessionId);
        Assert.Equal(participantUser.Id, joinResponse.Participant.UserId);
        Assert.Null(joinResponse.CurrentQuestion);
        var joinedEnvelope = await host.NextEnvelopeAsync(WebSocketEnum.MessageContentType.QuizSessionParticipantJoined);
        Assert.Equal("QuizSessionHub", joinedEnvelope.GetProperty("action").GetString());
        Assert.Equal(participantClient.Connection.ConnectionId, joinedEnvelope.GetProperty("data").GetProperty("senderId").GetString());
        Assert.Equal(participantUser.Id, joinedEnvelope.GetProperty("data").GetProperty("message").GetProperty("userId").GetInt32());

        await ControlAsync(host, sessionId, "/start");
        var started = await participantClient.NextAsync(WebSocketEnum.MessageContentType.QuizSessionStarted);
        Assert.Equal("Active", started.GetProperty("state").GetString());
        Assert.Equal(quiz.Title, started.GetProperty("quizTitle").GetString());

        await ControlAsync(host, sessionId, "/advance-question");
        var question = await participantClient.NextAsync(WebSocketEnum.MessageContentType.QuizSessionQuestionStarted);
        var questionId = question.GetProperty("questionId").GetInt32();
        Assert.Equal(0, question.GetProperty("questionIndex").GetInt32());
        foreach (var answer in question.GetProperty("answers").EnumerateArray())
        {
            Assert.False(answer.TryGetProperty("isCorrect", out _), "Live questions must not reveal the correct answer");
        }

        var result = await (await SubmitAsync(participantClient, sessionId, questionId, correctAnswerId, 3))
            .ShouldHaveStatus<SubmitQuizSessionAnswerResponse>(HttpStatusCode.OK);
        Assert.True(result.IsCorrect);
        Assert.True(result.NewScore >= 1);
        var score = await host.NextAsync(WebSocketEnum.MessageContentType.QuizSessionScoreUpdated);
        Assert.Equal(participantUser.Id, score.GetProperty("userId").GetInt32());

        var duplicate = await (await SubmitAsync(participantClient, sessionId, questionId, correctAnswerId, 3)).ShouldHaveStatus(HttpStatusCode.Conflict);
        Assert.Contains("already answered", duplicate.Str("detail"));

        await ControlAsync(host, sessionId, "/advance-question");
        foreach (var client in new[] { host, participantClient })
        {
            var completed = await client.NextAsync(WebSocketEnum.MessageContentType.QuizSessionQuestionCompleted);
            Assert.Equal("BetweenQuestions", completed.GetProperty("state").GetString());

            var message = await client.NextAsync(WebSocketEnum.MessageContentType.QuizSessionCompleted);
            Assert.Equal("ShowingResults", message.GetProperty("state").GetString());
            var ended = message.GetProperty("results");
            Assert.Equal(sessionId, ended.GetProperty("sessionId").GetInt32());
            Assert.Equal("Completed", ended.GetProperty("status").GetString());
            Assert.Equal(quiz.Title, ended.GetProperty("quizTitle").GetString());
            Assert.Equal(1, ended.GetProperty("totalParticipants").GetInt32());
            var top = ended.GetProperty("topParticipants")[0];
            Assert.Equal(participantUser.Id, top.GetProperty("userId").GetInt32());
            Assert.Equal(participantUser.UserName, top.GetProperty("username").GetString());
            Assert.Equal(1, top.GetProperty("rank").GetInt32());
            Assert.Equal(score.GetProperty("score").GetDecimal(), top.GetProperty("score").GetDecimal());
        }

        var results = await api.Client(hostUser).GetAsync<QuizSessionResultResponse>($"/api/quiz-sessions/{sessionId}/results");
        Assert.Equal(sessionId, results.Id);
        Assert.Equal(participantUser.Id, results.Participants[0].UserId);
    }

    [Fact]
    public async Task SubscribeHost_HostReceivesUpdatesWithoutJoining()
    {
        var (hostUser, _, session) = await CreateSessionAsync(questionCount: 1);
        var sessionId = session.Id;
        var participantUser = await api.CreateUserAsync("participant");
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var participantClient = await HubClient.ConnectAsync(api, participantUser);

        var subscription = await (await host.PostAsync(Live(sessionId, "/host-subscription")))
            .ShouldHaveStatus<SubscribeQuizSessionHostResponse>(HttpStatusCode.OK);
        Assert.Null(subscription.CurrentQuestion);

        await JoinAsync(participantClient, sessionId);
        var joined = await host.NextAsync(WebSocketEnum.MessageContentType.QuizSessionParticipantJoined);
        Assert.Equal(participantUser.Id, joined.GetProperty("userId").GetInt32());

        await ControlAsync(host, sessionId, "/start");
        await ControlAsync(host, sessionId, "/advance-question");
        var question = await host.NextAsync(WebSocketEnum.MessageContentType.QuizSessionQuestionStarted);
        Assert.Equal(0, question.GetProperty("questionIndex").GetInt32());

        var details = await api.Client(hostUser).GetAsync<QuizSessionDetailsResponse>(Live(sessionId));
        Assert.Single(details.Participants);
    }

    [Fact]
    public async Task SubscribeHost_ActiveSession_ReturnsCurrentQuestionOnNewConnection()
    {
        var (hostUser, _, session) = await CreateSessionAsync(questionCount: 1);
        await using var firstTab = await HubClient.ConnectAsync(api, hostUser);
        await ControlAsync(firstTab, session.Id, "/start");
        await ControlAsync(firstTab, session.Id, "/advance-question");

        await using var reloadedTab = await HubClient.ConnectAsync(api, hostUser);
        var subscription = await (await reloadedTab.PostAsync(Live(session.Id, "/host-subscription")))
            .ShouldHaveStatus<SubscribeQuizSessionHostResponse>(HttpStatusCode.OK);

        Assert.NotNull(subscription.CurrentQuestion);
        Assert.Equal(0, subscription.CurrentQuestion.QuestionIndex);
        Assert.InRange(subscription.CurrentQuestion.RemainingSeconds, 1, subscription.CurrentQuestion.TimeLimitSeconds);
    }

    [Fact]
    public async Task AnswerKey_HiddenWhileQuestionIsOpen_ShownOnceHostMovesOn()
    {
        var (hostUser, quiz, session) = await CreateSessionAsync(questionCount: 2);
        var first = (await api.GetPublishedQuestionsAsync(quiz))[0];
        var participantUser = await api.CreateUserAsync("participant");
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var participantHub = await HubClient.ConnectAsync(api, participantUser);
        await JoinAsync(participantHub, session.Id);
        await ControlAsync(host, session.Id, "/start");
        await ControlAsync(host, session.Id, "/advance-question");

        var participant = api.Client(participantUser);
        var keyUrl = Live(session.Id, $"/questions/{first.Id}/answer-key");
        await (await participant.GetAsync(keyUrl)).ShouldHaveStatus(HttpStatusCode.Conflict);

        await ControlAsync(host, session.Id, "/advance-question");
        var key = await (await participant.GetAsync(keyUrl))
            .ShouldHaveStatus<QuizSessionAnswerKeyResponse>(HttpStatusCode.OK);
        var correct = first.Answers.Where(answer => answer.IsCorrect).ToList();
        Assert.Equal(first.Id, key.QuestionId);
        Assert.Equal(correct.Select(answer => answer.Id).Order(), key.CorrectAnswerIds.Order());
        Assert.Equal(correct.Select(answer => answer.Text).Order(), key.CorrectAnswers.Order());

        await (await participant.GetAsync(Live(session.Id, "/questions/999999/answer-key")))
            .ShouldHaveStatus(HttpStatusCode.NotFound);
        var outsider = api.Client(await api.CreateUserAsync("outsider"));
        await (await outsider.GetAsync(keyUrl)).ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task SubscribeHost_NonHost_ReturnsForbidden()
    {
        var (_, _, session) = await CreateSessionAsync();
        await using var outsider = await HubClient.ConnectAsync(api, await api.CreateUserAsync("outsider"));

        await (await outsider.PostAsync(Live(session.Id, "/host-subscription"))).ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Messages_GoOnlyToConnectionsThatJoinedTheSession()
    {
        var (hostUser, _, session) = await CreateSessionAsync();
        await using var joined = await HubClient.ConnectAsync(api, hostUser);
        // The same user's other tab: connected, but it did not join this session
        await using var otherTab = await HubClient.ConnectAsync(api, hostUser);
        await JoinAsync(joined, session.Id);

        await ControlAsync(joined, session.Id, "/start");

        await joined.NextAsync(WebSocketEnum.MessageContentType.QuizSessionStarted);
        await Assert.ThrowsAsync<TimeoutException>(() =>
            otherTab.NextAsync(WebSocketEnum.MessageContentType.QuizSessionStarted, timeoutSeconds: 1));
    }

    [Fact]
    public async Task Join_WithoutConnectionHeader_ReturnsBadRequest()
    {
        var (_, _, session) = await CreateSessionAsync();

        var response = await api.Client(await api.CreateUserAsync("participant")).PostAsJsonAsync(Live(session.Id, "/join"), new { });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Join_WithoutOwnedConnection_RejectsBeforeSaving(bool useAnotherUsersConnection)
    {
        var (hostUser, _, session) = await CreateSessionAsync();
        var sessionId = session.Id;
        var participantUser = await api.CreateUserAsync("participant");
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        using var client = api.Client(participantUser);
        client.DefaultRequestHeaders.Add("Ws-Connection-Id",
            useAnotherUsersConnection ? host.Connection.ConnectionId! : Guid.NewGuid().ToString());

        await (await client.PostAsJsonAsync(Live(sessionId, "/join"), new { })).ShouldHaveStatus(HttpStatusCode.BadRequest);

        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.False(await db.QuizSessionParticipants.AnyAsync(p => p.QuizSessionId == sessionId && p.UserId == participantUser.Id));
    }

    [Fact]
    public async Task Join_ConcurrentRequests_StoresOneParticipant()
    {
        var (_, _, session) = await CreateSessionAsync();
        var participantUser = await api.CreateUserAsync("participant");
        await using var participantClient = await HubClient.ConnectAsync(api, participantUser);
        var url = Live(session.Id, "/join");

        var responses = await Task.WhenAll(participantClient.PostAsync(url), participantClient.PostAsync(url));

        Assert.Contains(responses, response => response.StatusCode == HttpStatusCode.OK);
        Assert.All(responses, response => Assert.True(response.StatusCode is HttpStatusCode.OK or HttpStatusCode.Conflict));
        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.Equal(1, await db.QuizSessionParticipants.CountAsync(participant =>
            participant.QuizSessionId == session.Id && participant.UserId == participantUser.Id));
    }

    [Fact]
    public async Task Join_AfterReconnect_ReceivesUpdatesOnNewConnection()
    {
        var (hostUser, _, session) = await CreateSessionAsync();
        var sessionId = session.Id;
        var participantUser = await api.CreateUserAsync("participant");
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await JoinAsync(host, sessionId);

        await using (var original = await HubClient.ConnectAsync(api, participantUser))
        {
            await JoinAsync(original, sessionId);
        }

        await host.NextAsync(WebSocketEnum.MessageContentType.QuizSessionParticipantLeft);

        await using var reconnected = await HubClient.ConnectAsync(api, participantUser);
        await JoinAsync(reconnected, sessionId);
        await ControlAsync(host, sessionId, "/start");
        await reconnected.NextAsync(WebSocketEnum.MessageContentType.QuizSessionStarted);

        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var participant = await db.QuizSessionParticipants.SingleAsync(p => p.QuizSessionId == sessionId && p.UserId == participantUser.Id);
        Assert.Equal(reconnected.Connection.ConnectionId, participant.ConnectionId);
        Assert.True(participant.IsActive);
    }

    [Fact]
    public async Task Join_AfterSubmittingCurrentQuestion_ReturnsCurrentQuestionSubmission()
    {
        var (hostUser, quiz, session) = await CreateSessionAsync();
        var sessionId = session.Id;
        var question = Assert.Single(await api.GetPublishedQuestionsAsync(quiz));
        var correctAnswer = question.Answers.First(answer => answer.IsCorrect);
        var participantUser = await api.CreateUserAsync("participant");
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await JoinAsync(host, sessionId);

        SubmitQuizSessionAnswerResponse submitResponse;
        await using (var original = await HubClient.ConnectAsync(api, participantUser))
        {
            await JoinAsync(original, sessionId);
            await ControlAsync(host, sessionId, "/start");
            await ControlAsync(host, sessionId, "/advance-question");
            submitResponse = await (await SubmitAsync(original, sessionId, question.Id, correctAnswer.Id, 2))
                .ShouldHaveStatus<SubmitQuizSessionAnswerResponse>(HttpStatusCode.OK);
        }

        await using var reconnected = await HubClient.ConnectAsync(api, participantUser);
        var rejoined = await JoinAsync(reconnected, sessionId);

        Assert.NotNull(rejoined.CurrentQuestion);
        Assert.NotNull(rejoined.CurrentQuestionSubmission);
        Assert.Equal(submitResponse.IsCorrect, rejoined.CurrentQuestionSubmission.IsCorrect);
        Assert.Equal(submitResponse.Points, rejoined.CurrentQuestionSubmission.Points);
    }

    [Fact]
    public async Task Start_BroadcastFails_StillReturnsSuccessWithActiveSession()
    {
        var (hostUser, _, session) = await CreateSessionAsync();
        var sessionId = session.Id;
        await using var connection = await HubClient.ConnectAsync(api, hostUser);
        await JoinAsync(connection, sessionId);
        var failingBroadcast = new FailingBroadcast();
        await using var app = api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("Database:MigrateOnStartup", "false");
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IWebSocketService>();
                services.AddSingleton<IWebSocketService>(failingBroadcast);
            });
        });
        using var client = app.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", hostUser.Token);

        await (await client.PostAsync(Live(sessionId, "/start"), null)).ShouldHaveStatus(HttpStatusCode.NoContent);

        Assert.Equal(1, failingBroadcast.Attempts);
        var saved = await api.Client(hostUser).GetAsync<QuizSessionDetailsResponse>(Live(sessionId));
        Assert.Equal("Active", saved.Status);
    }

    private sealed class FailingBroadcast : IWebSocketService
    {
        public int Attempts { get; private set; }

        public Task SendAsync<T>(string connectionId, WebSocketMessage<T> message, CancellationToken cancellationToken = default) =>
            throw new InvalidOperationException("Expected a session broadcast");

        public Task SendAsync<T>(IEnumerable<string> connectionIds, WebSocketMessage<T> message, CancellationToken cancellationToken = default)
        {
            Attempts++;
            throw new InvalidOperationException("Simulated realtime send failure");
        }
    }

    [Fact]
    public async Task SubmitAnswer_ConcurrentSubmissions_OnlyOneAnswerAndScoreAreSaved()
    {
        var (hostUser, quiz, session) = await CreateSessionAsync();
        var sessionId = session.Id;
        var participantUser = await api.CreateUserAsync("participant");
        var question = (await api.GetPublishedQuestionsAsync(quiz))[0];
        var questionId = question.Id;
        var answerId = question.Answers.First(answer => answer.IsCorrect).Id;

        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var participantClient = await HubClient.ConnectAsync(api, participantUser);
        await JoinAsync(host, sessionId);
        await JoinAsync(participantClient, sessionId);
        await ControlAsync(host, sessionId, "/start");
        await ControlAsync(host, sessionId, "/advance-question");

        var responses = await Task.WhenAll(
            participantClient.PostAsync(Live(sessionId, "/answers"), new { questionId, answerId, timeTaken = 30 }),
            participantClient.PostAsync(Live(sessionId, "/answers"), new { questionId, answerId, timeTaken = 30 }));

        Assert.Single(responses, response => response.StatusCode == HttpStatusCode.OK);
        var rejected = Assert.Single(responses, response => response.StatusCode != HttpStatusCode.OK);
        Assert.Contains("already answered", (await rejected.ShouldHaveStatus(HttpStatusCode.Conflict)).Str("detail"));
        var score = await host.NextAsync(WebSocketEnum.MessageContentType.QuizSessionScoreUpdated);
        Assert.Equal(participantUser.Id, score.GetProperty("userId").GetInt32());
        Assert.Equal(1m, score.GetProperty("score").GetDecimal());

        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var participant = await db.QuizSessionParticipants.SingleAsync(p => p.QuizSessionId == sessionId && p.UserId == participantUser.Id);
        var persistedAnswer = Assert.Single(await db.QuizSessionAnswers
            .Where(a => a.QuizSessionId == sessionId && a.ParticipantId == participant.Id && a.QuestionId == questionId)
            .ToListAsync());
        Assert.Equal(1m, persistedAnswer.EarnedPoints);
        Assert.Equal(persistedAnswer.EarnedPoints, participant.Score);
        Assert.Equal(answerId, persistedAnswer.AnswerId);
        Assert.Contains("selectedAnswerId", persistedAnswer.SubmittedPayload);
    }

    [Theory]
    [InlineData(false, HttpStatusCode.BadRequest, "Invalid question")]
    [InlineData(true, HttpStatusCode.Conflict, "Session is not active")]
    public async Task SubmitAnswer_HostUpdatesSessionConcurrently_RejectsStaleAnswer(bool endSession
        , HttpStatusCode expectedStatus
        , string expectedDetail)
    {
        var (hostUser, quiz, session) = await CreateSessionAsync(questionCount: 2);
        var sessionId = session.Id;
        var participantUser = await api.CreateUserAsync("participant");
        var question = (await api.GetPublishedQuestionsAsync(quiz))[0];
        var correctAnswer = question.Answers.First(answer => answer.IsCorrect);

        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var participantClient = await HubClient.ConnectAsync(api, participantUser);
        await JoinAsync(host, sessionId);
        await JoinAsync(participantClient, sessionId);
        await ControlAsync(host, sessionId, "/start");
        await ControlAsync(host, sessionId, "/advance-question");

        await using var hostScope = api.Services.CreateAsyncScope();
        var hostDb = hostScope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var unitOfWork = hostScope.ServiceProvider.GetRequiredService<IUnitOfWork>();
        await using var observerScope = api.Services.CreateAsyncScope();
        var observerDb = observerScope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(15));

        var pendingSubmission = await unitOfWork.ExecuteTransactionAsync(async token =>
        {
            var liveSession = await hostDb.QuizSessions
                .Include(candidate => candidate.Publication)
                .ThenInclude(publication => publication.Questions)
                .SingleAsync(candidate => candidate.Id == sessionId, token);
            if (endSession)
            {
                liveSession.End(hostUser.Id, DateTime.UtcNow);
            }
            else
            {
                liveSession.AdvanceQuestion(hostUser.Id, DateTime.UtcNow);
            }
            await unitOfWork.SaveChangesAsync(token);

            var hostBackendId = await hostDb.Database
                .SqlQuery<int>($"SELECT pg_backend_pid() AS \"Value\"")
                .SingleAsync(token);
            var pendingAnswer = SubmitAsync(participantClient, sessionId, question.Id, correctAnswer.Id, 20);

            // Commit only after the competing request reaches the uncommitted host update,
            // or completes without waiting on implementations that allow the stale answer.
            while (!pendingAnswer.IsCompleted)
            {
                var waiting = await observerDb.Database.SqlQuery<bool>($"""
                    SELECT EXISTS (
                        SELECT 1
                        FROM pg_stat_activity AS activity
                        WHERE {hostBackendId} = ANY(pg_blocking_pids(activity.pid))
                    ) AS "Value"
                    """).SingleAsync(token);
                if (waiting)
                {
                    break;
                }

                await Task.Delay(25, token);
            }

            return pendingAnswer;
        }, cancellationToken: timeout.Token);

        using var response = await pendingSubmission.WaitAsync(timeout.Token);
        Assert.Equal(expectedDetail, (await response.ShouldHaveStatus(expectedStatus)).Str("detail"));
        Assert.False(await observerDb.QuizSessionAnswers.AnyAsync(answer => answer.QuizSessionId == sessionId, timeout.Token));
    }

    [Fact]
    public async Task EndLive_SendsResultsAndCompletesSession()
    {
        var (hostUser, _, session) = await CreateSessionAsync(questionCount: 2);
        var sessionId = session.Id;
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await JoinAsync(host, sessionId);
        await ControlAsync(host, sessionId, "/start");

        await ControlAsync(host, sessionId, "/end");

        var message = await host.NextAsync(WebSocketEnum.MessageContentType.QuizSessionEnded);
        Assert.Equal("Ended", message.GetProperty("state").GetString());
        var ended = message.GetProperty("results");
        Assert.Equal(sessionId, ended.GetProperty("id").GetInt32());
        Assert.Equal(0, ended.GetProperty("totalParticipants").GetInt32());
        Assert.Equal("Completed", (await api.Client(hostUser).GetAsync<QuizSessionDetailsResponse>($"/api/quiz-sessions/{sessionId}")).Status);
        await ControlAsync(host, sessionId, "/end", HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Disconnect_ThenRejoin_ReportsLeavingAndReactivatesTheParticipant()
    {
        var (hostUser, _, session) = await CreateSessionAsync();
        var sessionId = session.Id;
        var participantUser = await api.CreateUserAsync("participant");
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await JoinAsync(host, sessionId);
        await host.NextAsync(WebSocketEnum.MessageContentType.QuizSessionParticipantJoined);

        await using (var participantClient = await HubClient.ConnectAsync(api, participantUser))
        {
            await JoinAsync(participantClient, sessionId);
            await host.NextAsync(WebSocketEnum.MessageContentType.QuizSessionParticipantJoined);
        }

        var left = await host.NextAsync(WebSocketEnum.MessageContentType.QuizSessionParticipantLeft);
        Assert.Equal(participantUser.Id, left.GetProperty("userId").GetInt32());
        Assert.Equal(JsonValueKind.String, left.GetProperty("leftAt").ValueKind);
        var afterLeaving = await api.Client(hostUser).GetAsync<QuizSessionDetailsResponse>($"/api/quiz-sessions/{sessionId}");
        Assert.DoesNotContain(participantUser.Id, afterLeaving.Participants.Select(participant => participant.UserId));

        await using var rejoined = await HubClient.ConnectAsync(api, participantUser);
        await JoinAsync(rejoined, sessionId);
        Assert.True((await host.NextAsync(WebSocketEnum.MessageContentType.QuizSessionParticipantJoined)).GetProperty("isActive").GetBoolean());
        var afterRejoining = await api.Client(hostUser).GetAsync<QuizSessionDetailsResponse>($"/api/quiz-sessions/{sessionId}");
        Assert.Contains(participantUser.Id, afterRejoining.Participants.Select(participant => participant.UserId));
    }

    [Fact]
    public async Task StartSession_NonHost_IsForbidden()
    {
        var (_, _, session) = await CreateSessionAsync();
        await using var participantClient = await HubClient.ConnectAsync(api, await api.CreateUserAsync("participant"));
        await JoinAsync(participantClient, session.Id);

        var response = await participantClient.PostAsync(Live(session.Id, "/start"));

        Assert.Contains("Only the host", (await response.ShouldHaveStatus(HttpStatusCode.Forbidden)).Str("detail"));
    }

    [Fact]
    public async Task SubmitAnswer_NegativeTimeTaken_GetsNoExtraBonus()
    {
        var (hostUser, quiz, session) = await CreateSessionAsync(questionCount: 1);
        var sessionId = session.Id;
        var correctAnswerId = (await api.GetPublishedQuestionsAsync(quiz))[0].Answers.First(answer => answer.IsCorrect).Id;
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var participantClient = await HubClient.ConnectAsync(api, await api.CreateUserAsync("participant"));
        await JoinAsync(participantClient, sessionId);
        await ControlAsync(host, sessionId, "/start");
        await ControlAsync(host, sessionId, "/advance-question");
        var questionId = (await participantClient.NextAsync(WebSocketEnum.MessageContentType.QuizSessionQuestionStarted)).GetProperty("questionId").GetInt32();

        var result = await (await SubmitAsync(participantClient, sessionId, questionId, correctAnswerId, -100000))
            .ShouldHaveStatus<SubmitQuizSessionAnswerResponse>(HttpStatusCode.OK);

        // 1 point question: base 1 + at most 50% bonus (rounded) => never more than 2.
        Assert.InRange(result.Points, 1, 2);
    }

    [Fact]
    public async Task SubmitAnswer_ClientSendsZeroTimeTaken_ComputesFromServerClock()
    {
        var (hostUser, quiz, session) = await CreateSessionAsync(questionCount: 1);
        var sessionId = session.Id;
        var correctAnswerId = (await api.GetPublishedQuestionsAsync(quiz))[0].Answers.First(answer => answer.IsCorrect).Id;
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var participantClient = await HubClient.ConnectAsync(api, await api.CreateUserAsync("participant"));
        await JoinAsync(participantClient, sessionId);
        await ControlAsync(host, sessionId, "/start");
        await ControlAsync(host, sessionId, "/advance-question");
        var questionId = (await participantClient.NextAsync(WebSocketEnum.MessageContentType.QuizSessionQuestionStarted)).GetProperty("questionId").GetInt32();

        // Backdate CurrentQuestionStartedAt by 25 seconds (default limit is 30s) to verify the server ignores client timeTaken = 0.
        using (var scope = api.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var entity = await db.QuizSessions.SingleAsync(candidate => candidate.Id == sessionId);
            db.Entry(entity).Property(candidate => candidate.CurrentQuestionStartedAt).CurrentValue = DateTime.UtcNow.AddSeconds(-25);
            await db.SaveChangesAsync();
        }

        var result = await (await SubmitAsync(participantClient, sessionId, questionId, correctAnswerId, timeTaken: 0))
            .ShouldHaveStatus<SubmitQuizSessionAnswerResponse>(HttpStatusCode.OK);

        Assert.NotNull(result.TimeTaken);
        Assert.InRange(result.TimeTaken.Value, 25, 30);
        Assert.Equal(0m, result.TimeBonus);
    }

    [Fact]
    public async Task SubmitAnswer_AfterQuestionTimeLimit_ReturnsConflict()
    {
        var (hostUser, quiz, session) = await CreateSessionAsync(questionCount: 1);
        var sessionId = session.Id;
        var correctAnswerId = (await api.GetPublishedQuestionsAsync(quiz))[0].Answers.First(answer => answer.IsCorrect).Id;
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var participantClient = await HubClient.ConnectAsync(api, await api.CreateUserAsync("participant"));
        await JoinAsync(participantClient, sessionId);
        await ControlAsync(host, sessionId, "/start");
        await ControlAsync(host, sessionId, "/advance-question");
        var questionId = (await participantClient.NextAsync(WebSocketEnum.MessageContentType.QuizSessionQuestionStarted)).GetProperty("questionId").GetInt32();

        using (var scope = api.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var entity = await db.QuizSessions.SingleAsync(candidate => candidate.Id == sessionId);
            db.Entry(entity).Property(candidate => candidate.CurrentQuestionStartedAt).CurrentValue = DateTime.UtcNow.AddSeconds(-60);
            await db.SaveChangesAsync();
        }

        var response = await SubmitAsync(participantClient, sessionId, questionId, correctAnswerId, timeTaken: 1);

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Join_LateJoinerGetsTheCurrentQuestion()
    {
        var (hostUser, _, session) = await CreateSessionAsync(questionCount: 1);
        var sessionId = session.Id;
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await ControlAsync(host, sessionId, "/start");
        await ControlAsync(host, sessionId, "/advance-question");
        await using var participantClient = await HubClient.ConnectAsync(api, await api.CreateUserAsync("participant"));

        var joined = await JoinAsync(participantClient, sessionId);

        Assert.Equal(0, joined.CurrentQuestion!.QuestionIndex);
    }

    [Fact]
    public async Task Join_PrivateQuizRequiresCodeForNewParticipants()
    {
        var host = await api.CreateUserAsync("host");
        var quiz = await api.CreateQuizAsync(host, isPublic: false);
        var participantUser = await api.CreateUserAsync("participant");
        var request = new CreateQuizSessionRequest { QuizId = quiz.Id };
        await (await api.Client(participantUser).PostAsJsonAsync("/api/quiz-sessions", request)).ShouldHaveStatus(HttpStatusCode.NotFound);

        var session = await CreateSessionAsync(api.Client(host), request);
        var sessionId = session.Id;
        await api.Client(participantUser).GetJsonAsync($"/api/quiz-sessions/{sessionId}", HttpStatusCode.NotFound);
        var invitation = await api.Client(participantUser).GetAsync<QuizSessionJoinResponse>($"/api/quiz-sessions/by-join-code/{session.JoinCode}");
        Assert.Equal(sessionId, invitation.Id);

        await using var connection = await HubClient.ConnectAsync(api, participantUser);
        await (await connection.PostAsync(Live(sessionId, "/join"))).ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await connection.PostAsync(Live(sessionId, "/join"), new { joinCode = "invalid" })).ShouldHaveStatus(HttpStatusCode.NotFound);
        await JoinAsync(connection, sessionId, session.JoinCode);
        Assert.Equal(sessionId, (await api.Client(participantUser).GetAsync<QuizSessionDetailsResponse>($"/api/quiz-sessions/{sessionId}")).Id);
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
        await MoveSessionAsync(staleWaiting, QuizSessionStatus.Waiting,
            createdAt: now - QuizSessionLifetime.WaitingTimeout - TimeSpan.FromMinutes(1), startedAt: null);
        await MoveSessionAsync(staleActive, QuizSessionStatus.Active,
            createdAt: now.AddDays(-1), startedAt: now - QuizSessionLifetime.ActiveTimeout - TimeSpan.FromMinutes(1));
        await MoveSessionAsync(recentActive, QuizSessionStatus.Active,
            createdAt: now.AddDays(-1), startedAt: now - QuizSessionLifetime.ActiveTimeout + TimeSpan.FromMinutes(5));

        await scope.ServiceProvider.GetRequiredService<CleanAbandonedQuizSessionsJob>().ExecuteAsync(CancellationToken.None);

        var ids = new[] { staleWaiting, staleActive, recentActive, recentWaiting }.Select(session => session.Id).ToList();
        var sessions = await db.QuizSessions.AsNoTracking()
            .Where(s => ids.Contains(s.Id))
            .ToDictionaryAsync(s => s.Id);
        Assert.Equal(QuizSessionStatus.Completed, sessions[staleWaiting.Id].Status);
        Assert.NotNull(sessions[staleWaiting.Id].EndedAt);
        Assert.Equal(QuizSessionStatus.Completed, sessions[staleActive.Id].Status);
        Assert.Equal(QuizSessionStatus.Active, sessions[recentActive.Id].Status);
        Assert.Equal(QuizSessionStatus.Waiting, sessions[recentWaiting.Id].Status);
        await api.Client(host).GetJsonAsync($"/api/quiz-sessions/by-join-code/{staleWaiting.JoinCode}", HttpStatusCode.BadRequest);

        Task<int> MoveSessionAsync(QuizSessionDetailsResponse session, QuizSessionStatus status, DateTime createdAt, DateTime? startedAt)
        {
            var id = session.Id;
            return db.QuizSessions.Where(s => s.Id == id).ExecuteUpdateAsync(setters => setters
                .SetProperty(s => s.Status, status)
                .SetProperty(s => s.CreatedAt, createdAt)
                .SetProperty(s => s.StartedAt, startedAt));
        }
    }

    #endregion

    #region Report

    [Fact]
    public async Task GetSessionReport_EarlyEndedWithSkippedAndUnansweredQuestions_ReturnsAccurateBreakdown()
    {
        var (hostUser, quiz, session) = await CreateSessionAsync(questionCount: 3);
        var sessionId = session.Id;
        var publishedQuestions = await api.GetPublishedQuestionsAsync(quiz);
        Assert.Equal(3, session.QuestionCount);

        var student1User = await api.CreateUserAsync("student1");
        var student2User = await api.CreateUserAsync("student2");
        var student3User = await api.CreateUserAsync("student3");

        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var student1 = await HubClient.ConnectAsync(api, student1User);
        await using var student2 = await HubClient.ConnectAsync(api, student2User);
        await using var student3 = await HubClient.ConnectAsync(api, student3User);

        // Host also joins the hub, but must be excluded from TotalParticipants.
        await JoinAsync(host, sessionId);
        await JoinAsync(student1, sessionId);
        await JoinAsync(student2, sessionId);
        await JoinAsync(student3, sessionId);

        await ControlAsync(host, sessionId, "/start");

        // Question 0: student1 answers correctly, student2 answers wrong, student3 skips.
        await ControlAsync(host, sessionId, "/advance-question");
        var q0 = publishedQuestions[0];
        var q0Correct = q0.Answers.First(answer => answer.IsCorrect);
        var q0Wrong = q0.Answers.First(answer => !answer.IsCorrect);
        await (await SubmitAsync(student1, sessionId, q0.Id, q0Correct.Id, 2)).ShouldHaveStatus(HttpStatusCode.OK);
        await (await SubmitAsync(student2, sessionId, q0.Id, q0Wrong.Id, 3)).ShouldHaveStatus(HttpStatusCode.OK);

        // Question 1: opened, but nobody answers it before host ends the session early.
        await ControlAsync(host, sessionId, "/advance-question");
        await ControlAsync(host, sessionId, "/end");

        var report = await api.Client(hostUser).GetAsync<QuizSessionReportResponse>($"/api/quiz-sessions/{sessionId}/report");

        Assert.Equal(sessionId, report.SessionId);
        Assert.Equal(quiz.Id, report.QuizId);
        Assert.Equal("Completed", report.Status);
        Assert.Equal(3, report.TotalParticipants);
        Assert.Equal(0, report.CompletedParticipants);
        Assert.Equal(3, report.TotalQuestionCount);
        Assert.Equal(2, report.OpenedQuestionCount);
        Assert.Equal(2, report.Questions.Count);

        var first = report.Questions[0];
        Assert.Equal(q0.Id, first.QuestionId);
        Assert.Equal(1, first.CorrectCount);
        Assert.Equal(1, first.IncorrectCount);
        Assert.Equal(1, first.UnansweredCount);
        Assert.Equal(report.TotalParticipants, first.CorrectCount + first.IncorrectCount + first.UnansweredCount);
        Assert.NotNull(first.MostCommonWrongAnswer);
        Assert.Equal(q0Wrong.Id, first.MostCommonWrongAnswer.AnswerId);
        Assert.Equal(1, first.MostCommonWrongAnswer.SelectionCount);

        var second = report.Questions[1];
        Assert.Equal(publishedQuestions[1].Id, second.QuestionId);
        Assert.Equal(0, second.CorrectCount);
        Assert.Equal(0, second.IncorrectCount);
        Assert.Equal(3, second.UnansweredCount);
        Assert.Null(second.MostCommonWrongAnswer);
    }

    [Fact]
    public async Task GetSessionReport_AfterQuizRepublished_PreservesPinnedPublicationSnapshot()
    {
        var (hostUser, quiz, session) = await CreateSessionAsync(questionCount: 1);
        var sessionId = session.Id;
        var originalPublished = await api.GetPublishedQuestionsAsync(quiz);
        var originalTitle = quiz.Title;

        var studentUser = await api.CreateUserAsync("student");
        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var student = await HubClient.ConnectAsync(api, studentUser);
        await JoinAsync(student, sessionId);
        await ControlAsync(host, sessionId, "/start");
        await ControlAsync(host, sessionId, "/advance-question");
        var correctAnswer = originalPublished[0].Answers.First(answer => answer.IsCorrect);
        await (await SubmitAsync(student, sessionId, originalPublished[0].Id, correctAnswer.Id, 2)).ShouldHaveStatus(HttpStatusCode.OK);
        await ControlAsync(host, sessionId, "/end");

        var hostClient = api.Client(hostUser);
        var draft = await hostClient.GetAsync<QuizResponse>($"/api/quizzes/{quiz.Id}/draft");
        var updateRequest = new UpdateQuizRequest
        {
            Title = $"{originalTitle} v2",
            Description = draft.Description,
            SubjectId = TestApi.SeededSubjectId,
            ThumbnailUrl = draft.Thumbnail,
            TimeMinutes = draft.TimeMinutes,
            Difficulty = draft.Difficulty,
            PassingScore = draft.PassingScore,
            IsPublic = draft.IsPublic,
            Tags = draft.Tags,
            Questions =
            [
                new UpdateQuestionRequest
                {
                    Id = draft.Questions[0].Id,
                    Text = "Updated question text after session",
                    QuestionType = draft.Questions[0].QuestionType,
                    Points = draft.Questions[0].Points,
                    ImageUrl = draft.Questions[0].ImageUrl,
                    Explanation = draft.Questions[0].Explanation,
                    Answers = draft.Questions[0].Answers.Select(answer => new UpdateAnswerRequest
                    {
                        Id = answer.Id,
                        Text = answer.Text,
                        IsCorrect = answer.IsCorrect,
                        Explanation = answer.Explanation,
                    }).ToList(),
                },
            ],
        };
        await (await hostClient.PutAsJsonAsync($"/api/quizzes/{quiz.Id}", updateRequest)).ShouldHaveStatus(HttpStatusCode.OK);
        await (await hostClient.PostAsync($"/api/quizzes/{quiz.Id}/publish", null)).ShouldHaveStatus(HttpStatusCode.OK);

        var report = await hostClient.GetAsync<QuizSessionReportResponse>($"/api/quiz-sessions/{sessionId}/report");

        Assert.Equal(originalTitle, report.QuizTitle);
        Assert.Equal(1, report.TotalParticipants);
        Assert.Equal(1, report.CompletedParticipants);
        Assert.Equal(originalPublished[0].Text, report.Questions[0].Text);
        Assert.Equal(1, report.Questions[0].CorrectCount);
    }

    [Fact]
    public async Task GetSessionReport_ParticipantOrOutsider_ReturnsForbidden()
    {
        var (_, _, session) = await CreateSessionAsync();
        var participantUser = await api.CreateUserAsync("participant");
        await using var participant = await HubClient.ConnectAsync(api, participantUser);
        await JoinAsync(participant, session.Id);

        await api.Client(participantUser).GetJsonAsync($"/api/quiz-sessions/{session.Id}/report", HttpStatusCode.Forbidden);
        await api.Client(await api.CreateUserAsync("outsider")).GetJsonAsync($"/api/quiz-sessions/{session.Id}/report", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetSessionReport_AnonymousAndUnknownSession_ReturnExpectedStatusCodes()
    {
        var (_, _, session) = await CreateSessionAsync();

        await api.Client().GetJsonAsync($"/api/quiz-sessions/{session.Id}/report", HttpStatusCode.Unauthorized);
        await api.Client(await api.CreateUserAsync()).GetJsonAsync($"/api/quiz-sessions/{int.MaxValue}/report", HttpStatusCode.NotFound);
    }

    #endregion

    #region Anonymous guest participation

    [Fact]
    public async Task GetSessionByJoinCode_Anonymous_ReturnsJoinInfo()
    {
        var (_, _, session) = await CreateSessionAsync();

        var info = await api.Client().GetAsync<QuizSessionJoinResponse>($"/api/quiz-sessions/by-join-code/{session.JoinCode}");

        Assert.Equal(session.Id, info.Id);
        Assert.Equal(session.QuizId, info.QuizId);
    }

    [Fact]
    public async Task JoinCode_AnyCaseAndSurroundingSpaces_FindsTheSession()
    {
        var (_, _, session) = await CreateSessionAsync();
        Assert.Equal(session.JoinCode.ToUpperInvariant(), session.JoinCode);
        var typed = session.JoinCode.ToLowerInvariant();

        var info = await api.Client().GetAsync<QuizSessionJoinResponse>($"/api/quiz-sessions/by-join-code/{typed}");
        Assert.Equal(session.Id, info.Id);

        await (await PostGuestTokenAsync(session.Id, $" {typed} ", "Guest"))
            .ShouldHaveStatus<CreateGuestSessionTokenResponse>(HttpStatusCode.OK);
    }

    private Task<HttpResponseMessage> PostGuestTokenAsync(int sessionId, string joinCode, string displayName) =>
        api.Client().PostAsJsonAsync(Live(sessionId, "/guest-tokens"),
            new CreateGuestSessionTokenRequest { JoinCode = joinCode, DisplayName = displayName });

    [Fact]
    public async Task CreateGuestToken_ValidatesJoinCodeNameAndJoinability()
    {
        var (host, _, session) = await CreateSessionAsync();

        await (await PostGuestTokenAsync(session.Id, "WRONG1", "Guest")).ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await PostGuestTokenAsync(session.Id, session.JoinCode, "   ")).ShouldHaveStatus(HttpStatusCode.BadRequest);

        await using var hostHub = await HubClient.ConnectAsync(api, host);
        await JoinAsync(hostHub, session.Id);
        await ControlAsync(hostHub, session.Id, "/end");

        await (await PostGuestTokenAsync(session.Id, session.JoinCode, "Guest")).ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task GuestSession_FullLiveFlow_AndScopeIsolation()
    {
        var (host, quiz, session) = await CreateSessionAsync(questionCount: 1);
        var (_, _, otherSession) = await CreateSessionAsync(questionCount: 1);

        var tokenResponse = await (await PostGuestTokenAsync(session.Id, session.JoinCode, "  Alice Guest  "))
            .ShouldHaveStatus<CreateGuestSessionTokenResponse>(HttpStatusCode.OK);

        Assert.Equal(session.Id, tokenResponse.SessionId);
        Assert.Equal("Alice Guest", tokenResponse.DisplayName);
        Assert.False(string.IsNullOrWhiteSpace(tokenResponse.Token));

        var guestHttp = api.Client();
        guestHttp.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", tokenResponse.Token);

        // A guest token cannot reach registered-user endpoints, host actions or another session.
        await guestHttp.GetJsonAsync("/api/auth/me", HttpStatusCode.Unauthorized);
        await (await guestHttp.PostAsync(Live(session.Id, "/start"), null)).ShouldHaveStatus(HttpStatusCode.Unauthorized);
        await guestHttp.GetJsonAsync(Live(session.Id, "/report"), HttpStatusCode.Unauthorized);
        await guestHttp.GetJsonAsync(Live(otherSession.Id), HttpStatusCode.NotFound);

        await using var hostHub = await HubClient.ConnectAsync(api, host);
        await JoinAsync(hostHub, session.Id);

        await using var guestHub = await HubClient.ConnectWithTokenAsync(api, tokenResponse.Token);
        var joined = await JoinAsync(guestHub, session.Id, session.JoinCode);

        Assert.True(joined.Participant.IsGuest);
        Assert.True(joined.Participant.UserId < 0);
        Assert.Equal("Alice Guest", joined.Participant.Username);

        var details = await guestHub.Http.GetAsync<QuizSessionDetailsResponse>(Live(session.Id));
        Assert.Contains(details.Participants, p => p.IsGuest && p.Username == "Alice Guest" && p.UserId == joined.Participant.UserId);

        var correctAnswerId = (await api.GetPublishedQuestionsAsync(quiz))[0].Answers.First(answer => answer.IsCorrect).Id;
        await ControlAsync(hostHub, session.Id, "/start");
        await ControlAsync(hostHub, session.Id, "/advance-question");
        var question = await guestHub.NextAsync(WebSocketEnum.MessageContentType.QuizSessionQuestionStarted);
        var questionId = question.GetProperty("questionId").GetInt32();

        var submitted = await (await SubmitAsync(guestHub, session.Id, questionId, correctAnswerId, 5))
            .ShouldHaveStatus<SubmitQuizSessionAnswerResponse>(HttpStatusCode.OK);
        Assert.True(submitted.IsCorrect);
        Assert.True(submitted.NewScore > 0);

        await ControlAsync(hostHub, session.Id, "/end");

        var results = await guestHub.Http.GetAsync<QuizSessionResultResponse>(Live(session.Id, "/results"));
        Assert.Equal(1, results.TotalParticipants);
        Assert.Contains(results.Participants, p => p.IsGuest && p.Username == "Alice Guest" && p.Score == submitted.NewScore);

        var report = await api.Client(host).GetAsync<QuizSessionReportResponse>(Live(session.Id, "/report"));
        Assert.Equal(1, report.TotalParticipants);
        Assert.Equal(1, report.Questions[0].CorrectCount);
    }

    #endregion

    #region Question types

    [Fact]
    public async Task SubmitAnswer_MultipleChoiceAndFillInTheBlank_GradesEveryTypeWithPartialCredit()
    {
        var hostUser = await api.CreateUserAsync("host");
        var quizBody = JsonSerializer.SerializeToNode(TestApi.QuizRequest(questionCount: 1))!;
        quizBody["questions"] = JsonSerializer.SerializeToNode(new object[]
        {
            new
            {
                text = "Which numbers are prime?",
                questionType = "MultipleChoice",
                points = 4,
                gradingConfig = """{"allowPartialCredit":true}""",
                answers = new[]
                {
                    new { text = "2", isCorrect = true },
                    new { text = "3", isCorrect = true },
                    new { text = "4", isCorrect = false },
                },
            },
            new
            {
                text = "Capital of Vietnam?",
                questionType = "FillInTheBlank",
                points = 2,
                answers = new[] { new { text = "Hanoi", isCorrect = true } },
            },
        });
        var quizId = await (await api.Client(hostUser).PostAsJsonAsync("/api/quizzes", quizBody))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);
        var quiz = await api.Client(hostUser).GetAsync<QuizResponse>($"/api/quizzes/{quizId}/draft");
        var questions = await api.GetPublishedQuestionsAsync(quiz);
        var session = await CreateSessionAsync(api.Client(hostUser), new CreateQuizSessionRequest { QuizId = quiz.Id });
        var participantUser = await api.CreateUserAsync("participant");

        await using var host = await HubClient.ConnectAsync(api, hostUser);
        await using var participant = await HubClient.ConnectAsync(api, participantUser);
        await JoinAsync(host, session.Id);
        await JoinAsync(participant, session.Id);
        await ControlAsync(host, session.Id, "/start");

        // Multiple choice: one of two correct options, no wrong ones, earns half the points and no time bonus.
        await ControlAsync(host, session.Id, "/advance-question");
        await participant.NextAsync(WebSocketEnum.MessageContentType.QuizSessionQuestionStarted);
        var multipleChoice = questions[0];
        var firstCorrect = multipleChoice.Answers.First(answer => answer.IsCorrect).Id;
        var partial = await (await participant.PostAsync(Live(session.Id, "/answers"),
                new { questionId = multipleChoice.Id, selectedAnswerIds = new[] { firstCorrect }, timeTaken = 1 }))
            .ShouldHaveStatus<SubmitQuizSessionAnswerResponse>(HttpStatusCode.OK);
        Assert.False(partial.IsCorrect);
        Assert.Equal(2m, partial.BasePoints);
        Assert.Equal(0m, partial.TimeBonus);
        Assert.Equal(2m, partial.NewScore);

        // Fill in the blank: participants get no answer rows, and the typed text is graded.
        await ControlAsync(host, session.Id, "/advance-question");
        var opened = await participant.NextAsync(WebSocketEnum.MessageContentType.QuizSessionQuestionStarted);
        Assert.Equal(1, opened.GetProperty("questionIndex").GetInt32());
        Assert.Equal("FillInTheBlank", opened.GetProperty("questionType").GetString());
        Assert.Empty(opened.GetProperty("answers").EnumerateArray());
        var typed = await (await participant.PostAsync(Live(session.Id, "/answers"),
                new { questionId = questions[1].Id, textAnswer = "Hanoi", timeTaken = 60 }))
            .ShouldHaveStatus<SubmitQuizSessionAnswerResponse>(HttpStatusCode.OK);
        Assert.True(typed.IsCorrect);
        Assert.Equal(2m, typed.BasePoints);
        Assert.Equal(2m + typed.BasePoints + typed.TimeBonus, typed.NewScore);

        await ControlAsync(host, session.Id, "/end");
        var report = await api.Client(hostUser).GetAsync<QuizSessionReportResponse>($"/api/quiz-sessions/{session.Id}/report");
        var multipleChoiceReport = report.Questions[0];
        Assert.True(multipleChoiceReport.HasAnswerBreakdown);
        Assert.Equal(1, multipleChoiceReport.IncorrectCount);
        Assert.Equal(1, multipleChoiceReport.Answers.Single(answer => answer.AnswerId == firstCorrect).SelectionCount);
        var fillInReport = report.Questions[1];
        Assert.False(fillInReport.HasAnswerBreakdown);
        Assert.Equal(1, fillInReport.CorrectCount);
    }

    #endregion
}
