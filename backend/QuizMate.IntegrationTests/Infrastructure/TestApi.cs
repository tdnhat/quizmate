using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Infrastructure.Data;

namespace QuizMate.IntegrationTests.Infrastructure;

public sealed record TestUser(int Id, string Email, string UserName, string Password, string Token);

/// <summary>Helpers that drive the API the way the frontend does (JSON over HTTP with a bearer token).</summary>
public static class TestApi
{
    /// <summary>VN-MOET, seeded by the migrations.</summary>
    public const int SeededCurriculumId = 1;
    public const string SeededSubjectName = "Test Literature";

    // Set once by QuizMateApiFactory after the host starts; the collection shares one database.
    public static int SeededGradeId { get; internal set; }
    public static int SeededSubjectId { get; internal set; }
    public static string SeededSubjectSlug { get; internal set; } = string.Empty;
    public static int SeededTopicId { get; internal set; }

    public static HttpClient Client(this WebApplicationFactory<Program> factory, TestUser? user = null)
    {
        var client = factory.CreateClient();
        if (user != null)
        {
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", user.Token);
        }
        return client;
    }

    /// <summary>Registers and logs in a user; with no <paramref name="personas"/> the account is a Student.</summary>
    public static async Task<TestUser> CreateUserAsync(this QuizMateApiFactory factory, string prefix = "user", params PersonaType[] personas)
    {
        var suffix = Guid.NewGuid().ToString("N")[..10];
        var userName = $"{prefix}{suffix}";
        var email = $"{userName}@example.test";
        var password = $"Pw-{suffix}Aa1!";

        var client = factory.Client();
        var register = await client.PostAsJsonAsync("/api/auth/register", new
        {
            username = userName,
            email,
            password,
            confirmPassword = password,
            personas = personas.Length > 0 ? personas : null,
        });
        await register.ShouldHaveStatus(HttpStatusCode.OK);

        return await factory.LoginAsync(email, password);
    }

    public static async Task<TestUser> CreateAdminAsync(this QuizMateApiFactory factory)
    {
        var user = await factory.CreateUserAsync("admin");
        using (var scope = factory.Services.CreateScope())
        {
            var users = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
            var account = await users.FindByEmailAsync(user.Email);
            var result = await users.AddToRoleAsync(account!, "Admin");
            Assert.True(result.Succeeded, string.Join(", ", result.Errors.Select(e => e.Description)));
        }
        // Log in again so the token carries the Admin role claim.
        return await factory.LoginAsync(user.Email, user.Password);
    }

    public static async Task<TestUser> LoginAsync(this QuizMateApiFactory factory, string email, string password)
    {
        var response = await factory.Client().PostAsJsonAsync("/api/auth/login", new { email, password });
        var body = await response.ShouldHaveStatus(HttpStatusCode.OK);
        return new TestUser(
            body.Int("id"),
            email,
            body["userName"]!.GetValue<string>(),
            password,
            body["token"]!.GetValue<string>());
    }

    /// <summary>Creates a quiz through the API; every question has answers "Right" (correct) and "Wrong".</summary>
    public static async Task<QuizResponse> CreateQuizAsync(
        this QuizMateApiFactory factory, TestUser owner, int questionCount = 2, bool isPublic = true, string? title = null)
    {
        var client = factory.Client(owner);
        var response = await client.PostAsJsonAsync("/api/quizzes", QuizRequest(title, questionCount, isPublic));
        var quizId = await response.ShouldHaveStatus<int>(HttpStatusCode.Created);
        return await client.GetAsync<QuizResponse>($"/api/quizzes/{quizId}/draft");
    }

    /// <summary>
    /// The questions participants and solo takers answer. They belong to the quiz's published copy, so their ids differ from the
    /// draft questions returned by the manage endpoint.
    /// </summary>
    public static async Task<List<QuestionResponse>> GetPublishedQuestionsAsync(this QuizMateApiFactory factory, QuizResponse quiz)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var copy = await db.Quizzes.AsNoTracking()
            .Where(row => row.Id == quiz.PublishedId)
            .Select(QuizResponse.GetSelection())
            .SingleAsync();
        return copy.Questions;
    }

    public static object QuizRequest(string? title = null, int questionCount = 2, bool isPublic = true) => new
    {
        title = title ?? $"Quiz {Guid.NewGuid():N}"[..16],
        description = "Integration test quiz",
        educationStage = QuizMate.Domain.Enums.EducationStage.UpperSecondary,
        curriculumId = SeededCurriculumId,
        gradeId = SeededGradeId,
        subjectId = SeededSubjectId,
        thumbnailUrl = "",
        timeMinutes = 10,
        difficulty = "Beginner",
        passingScore = 50,
        isPublic,
        tags = new[] { "test" },
        questions = Enumerable.Range(1, questionCount).Select(i => new
        {
            text = $"Question {i}?",
            questionType = "SingleChoice",
            points = 1,
            explanation = $"Explanation {i}",
            answers = new[]
            {
                new { text = "Right", isCorrect = true },
                new { text = "Wrong", isCorrect = false },
            },
        }).ToArray(),
    };

    /// <summary>Reads the body as JSON after asserting the status; shows the body when the status is wrong.</summary>
    public static async Task<JsonNode> ShouldHaveStatus(this HttpResponseMessage response, HttpStatusCode expected)
    {
        var text = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == expected,
            $"Expected {(int)expected} {expected} but got {(int)response.StatusCode} {response.StatusCode} " +
            $"for {response.RequestMessage?.Method} {response.RequestMessage?.RequestUri?.PathAndQuery}. Body: {text}");
        if (string.IsNullOrWhiteSpace(text))
        {
            return new JsonObject();
        }
        try
        {
            return JsonNode.Parse(text) ?? new JsonObject();
        }
        catch (JsonException)
        {
            // Some endpoints return plain text (e.g. Unauthorized("Invalid credentials")).
            return JsonValue.Create(text)!;
        }
    }

    /// <summary>Reads the body as <typeparamref name="T"/> after asserting the status, the way the frontend reads it.</summary>
    public static async Task<T> ShouldHaveStatus<T>(this HttpResponseMessage response, HttpStatusCode expected)
    {
        await response.ShouldHaveStatus(expected);
        var body = await response.Content.ReadFromJsonAsync<T>();
        Assert.NotNull(body);
        return body;
    }

    public static async Task<T> GetAsync<T>(this HttpClient client, string url, HttpStatusCode expected = HttpStatusCode.OK)
        => await (await client.GetAsync(url)).ShouldHaveStatus<T>(expected);

    public static async Task<JsonNode> GetJsonAsync(this HttpClient client, string url, HttpStatusCode expected = HttpStatusCode.OK)
        => await (await client.GetAsync(url)).ShouldHaveStatus(expected);

    public static string Str(this JsonNode node, string property) => node[property]!.GetValue<string>();

    public static int Int(this JsonNode node, string property) => node[property]!.GetValue<int>();

    public static MultipartFormDataContent PngUpload(string fileName = "image.png")
    {
        // 1x1 transparent PNG
        var bytes = Convert.FromBase64String(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==");
        var file = new ByteArrayContent(bytes);
        file.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        return new MultipartFormDataContent { { file, "file", fileName } };
    }
}
