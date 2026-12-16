using System.Collections.Concurrent;
using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.SignalR;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.IdentityModel.Tokens;
using QuizMate.Api.Hubs;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.QuizGeneration.Requests;
using QuizMate.Infrastructure.Http;
using QuizMate.Infrastructure.Services;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

/// <summary>Error format and current-user resolution shared by every endpoint.</summary>
[Collection(ApiCollection.Name)]
public sealed class CrossCuttingTests(QuizMateApiFactory api)
{
    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task RedisConsumers_ShutdownCleanly_InEitherResolutionOrder(bool cacheFirst)
    {
        await using var host = api.WithWebHostBuilder(_ => { });
        var key = $"shutdown-{Guid.NewGuid():N}";

        async Task ReadCacheAsync()
        {
            var cache = host.Services.GetRequiredService<IDistributedCache>();
            Assert.Null(await cache.GetAsync(key));
        }

        if (cacheFirst)
        {
            await ReadCacheAsync();
        }

        var hub = host.Services.GetRequiredService<IHubContext<WebSocketHub>>();
        await hub.Clients.Group(key).SendAsync("Probe");

        if (!cacheFirst)
        {
            await ReadCacheAsync();
        }

        // Disposing the real host must also unsubscribe SignalR after the cache has been used.
    }

    [Fact]
    public async Task Token_CarriesUserIdClaim()
    {
        var user = await api.CreateUserAsync();

        var token = new JwtSecurityTokenHandler().ReadJwtToken(user.Token);

        Assert.Equal(user.Id.ToString(System.Globalization.CultureInfo.InvariantCulture), token.Claims.Single(c => c.Type == JwtRegisteredClaimNames.NameId).Value);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("83d7b54f-9397-4bd4-8e1f-994c5e80301d")]
    [InlineData("123")]
    public async Task LegacyToken_ReturnsUnauthorized(string? legacyId)
    {
        var user = await api.CreateUserAsync();
        var client = api.Client();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", LegacyToken(user, legacyId));

        await client.GetJsonAsync("/api/auth/me", HttpStatusCode.Unauthorized);
    }

    [Theory]
    [InlineData("page=0", "Page")]
    [InlineData("pageSize=0", "PageSize")]
    [InlineData("pageSize=101", "PageSize")]
    public async Task QuizListing_InvalidPaginationReturnsValidationProblemDetails(string query, string field)
    {
        var response = await api.Client().GetAsync($"/api/quizzes?{query}");

        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.Equal(400, problem.Int("status"));
        Assert.Contains(problem["errors"]!.AsObject(),
            error => string.Equals(error.Key, field, StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public async Task DomainException_ReturnsProblemDetailsWithItsStatusAndMessage()
    {
        var response = await api.Client(await api.CreateUserAsync()).GetAsync("/api/quiz-sessions/by-join-code/nosuch");

        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = await response.ShouldHaveStatus(HttpStatusCode.NotFound);
        Assert.Equal(404, problem["status"]!.GetValue<int>());
        Assert.Equal("Session not found", problem.Str("detail"));
        Assert.False(string.IsNullOrEmpty(problem.Str("traceId")));
    }

    [Theory]
    [InlineData("Apply", true, true, HttpStatusCode.OK)]
    [InlineData("Apply", false, true, HttpStatusCode.OK)]
    [InlineData("Apply", true, true, HttpStatusCode.GatewayTimeout)]
    [InlineData("Unknown", true, true, HttpStatusCode.BadGateway)]
    [InlineData("Apply", true, false, HttpStatusCode.BadGateway)]
    public async Task AiService_Request_CarriesApiKeyTimestampAndHmacOfTheBody(
        string level, bool includeExplanations, bool hasExplanation, HttpStatusCode expected)
    {
        const string apiKey = "integration-ai-key";
        const string secretKey = "integration-ai-secret";
        var requests = new ConcurrentQueue<RecordedHttpRequest>();
        var aiResponse = $$"""
            {"title":"Signed","description":"d","difficulty":"Beginner","timeMinutes":1,"passingScore":70,
             "questions":[{"text":"q?","questionType":"SingleChoice","points":1,
                           "cognitiveLevel":"{{level}}","explanation":"{{(hasExplanation ? "Because." : "")}}",
                           "answers":[{"text":"a","isCorrect":true},{"text":"b","isCorrect":false}]}]}
            """;

        // The real AI client, with only the network replaced
        await using var host = api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("QuizAiService:ApiKey", apiKey);
            builder.UseSetting("QuizAiService:SecretKey", secretKey);
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IQuizAiService>();
                services.AddHttpClient<IQuizAiService, QuizAiService>()
                    .ConfigurePrimaryHttpMessageHandler(() => new RecordingHttpMessageHandler(requests,
                        expected == HttpStatusCode.GatewayTimeout ? null : aiResponse));
            });
        });
        var user = await api.CreateUserAsync();
        using var client = host.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", user.Token);

        var response = await client.PostAsJsonAsync("/api/quizzes/generate-draft", new GenerateQuizRequest
        {
            Title = "Signed",
            Difficulty = "Beginner",
            CurriculumId = TestApi.SeededCurriculumId,
            GradeId = TestApi.SeededGradeId,
            SubjectId = TestApi.SeededSubjectId,
            TopicId = TestApi.SeededTopicId,
            IncludeExplanations = includeExplanations,
            NumQuestions = 1,
        });

        var body = await response.ShouldHaveStatus(expected);
        if (expected == HttpStatusCode.OK)
        {
            var question = body["questions"]![0]!;
            Assert.Equal(level, question.Str("cognitiveLevel"));
            Assert.Equal(includeExplanations ? "Because." : null, question["explanation"]?.GetValue<string>());
        }

        var sent = Assert.Single(requests);
        var payload = System.Text.Json.Nodes.JsonNode.Parse(sent.Body)!;
        Assert.Equal(TestApi.SeededSubjectName, payload.Str("subject_name"));
        Assert.Equal("Test Grade 10", payload.Str("grade_name"));
        Assert.Equal("Test Topic", payload.Str("topic_name"));
        Assert.Equal("UpperSecondary", payload.Str("education_stage"));
        Assert.Equal(includeExplanations, payload["include_explanations"]!.GetValue<bool>());
        Assert.Equal(apiKey, sent.Headers[RequestHeader.XApiKey]);
        var timestamp = sent.Headers[RequestHeader.XTimestamp];
        Assert.InRange(long.Parse(timestamp, System.Globalization.CultureInfo.InvariantCulture),
            DateTimeOffset.UtcNow.AddMinutes(-1).ToUnixTimeSeconds(), DateTimeOffset.UtcNow.ToUnixTimeSeconds());
        Assert.Equal(HmacSignatureProvider.GenerateHmacSignature(sent.Body, timestamp, secretKey), sent.Headers[RequestHeader.XHMACSignature]);
    }

    [Fact]
    public async Task AiService_PartlyUsableResponse_KeepsTheUsableQuestionsAndReportsTheGap()
    {
        var requests = new ConcurrentQueue<RecordedHttpRequest>();
        // One usable question, one without a correct answer, and an unknown difficulty.
        const string aiResponse = """
            {"title":"","description":"d","difficulty":"Legendary","timeMinutes":1,"passingScore":70,
             "questions":[{"text":"Kept?","questionType":"SingleChoice","points":1,"cognitiveLevel":"Apply",
                           "answers":[{"text":"a","isCorrect":true},{"text":"b","isCorrect":false}]},
                          {"text":"Dropped?","questionType":"SingleChoice","points":1,"cognitiveLevel":"Apply",
                           "answers":[{"text":"a","isCorrect":false},{"text":"b","isCorrect":false}]}]}
            """;
        await using var host = api.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IQuizAiService>();
            services.AddHttpClient<IQuizAiService, QuizAiService>()
                .ConfigurePrimaryHttpMessageHandler(() => new RecordingHttpMessageHandler(requests, aiResponse));
        }));
        var user = await api.CreateUserAsync();
        using var client = host.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", user.Token);

        var body = await (await client.PostAsJsonAsync("/api/quizzes/generate-draft", new GenerateQuizRequest
        {
            Title = "Partial",
            Difficulty = "Intermediate",
            SubjectId = TestApi.SeededSubjectId,
            IncludeExplanations = false,
            NumQuestions = 3,
        })).ShouldHaveStatus(HttpStatusCode.OK);

        Assert.Equal("Kept?", Assert.Single(body["questions"]!.AsArray())!.Str("text"));
        Assert.Equal(2, body["missingQuestionCount"]!.GetValue<int>());
        Assert.Equal("Partial", body.Str("title"));
        Assert.Equal("Intermediate", body.Str("difficulty"));
    }

    /// <summary>A token issued before the integer ID cutover.</summary>
    private string LegacyToken(TestUser user, string? legacyId)
    {
        var config = api.Services.GetRequiredService<IConfiguration>();
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["JWT:SigningKey"]!));
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(JwtRegisteredClaimNames.GivenName, user.UserName),
            new(ClaimTypes.Role, "User"),
        };
        if (legacyId != null)
        {
            claims.Add(new Claim(JwtRegisteredClaimNames.NameId, legacyId));
        }
        var descriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(claims),
            Expires = DateTime.UtcNow.AddHours(1),
            SigningCredentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha512Signature),
            Issuer = config["JWT:Issuer"],
            Audience = config["JWT:Audience"],
        };
        var handler = new JwtSecurityTokenHandler();
        return handler.WriteToken(handler.CreateToken(descriptor));
    }
}
