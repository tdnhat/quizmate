using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class ResultTests(QuizMateApiFactory api)
{
    /// <summary>Answers the first <paramref name="correct"/> questions right and the rest wrong.</summary>
    private async Task<JsonNode> SubmitAsync(TestUser taker, JsonNode quiz, int correct)
    {
        var questions = (await api.Client().GetJsonAsync($"/api/quizzes/{quiz.Str("id")}"))["questions"]!.AsArray();
        var answers = questions.Select((q, i) => new
        {
            questionId = q!.Str("id"),
            answerId = q["answers"]!.AsArray()
                .First(a => a!["isCorrect"]!.GetValue<bool>() == i < correct)!.Str("id"),
        }).ToArray();

        var response = await api.Client(taker).PostAsJsonAsync("/api/results", new
        {
            quizId = quiz.Str("id"),
            timeTaken = 42,
            resultAnswers = answers,
        });
        return await response.ShouldHaveStatus(HttpStatusCode.Created);
    }

    #region Happy cases

    [Fact]
    public async Task Submit_ScoresOnTheServer()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 4);
        var taker = await api.CreateUserAsync();

        var result = await SubmitAsync(taker, quiz, correct: 3);

        Assert.Equal(3, result["score"]!.GetValue<int>());
        Assert.Equal(4, result["maxScore"]!.GetValue<int>());
        Assert.Equal(3, result["correctAnswersCount"]!.GetValue<int>());
        Assert.Equal(1, result["incorrectAnswersCount"]!.GetValue<int>());
        Assert.Equal(0.75, result["passRate"]!.GetValue<double>(), 3);
        Assert.Equal(taker.Id, result.Str("appUserId"));
    }

    [Fact]
    public async Task GetById_Taker_ReturnsResult()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var taker = await api.CreateUserAsync();
        var result = await SubmitAsync(taker, quiz, correct: 1);

        var body = await api.Client(taker).GetJsonAsync($"/api/results/{result.Str("id")}");

        Assert.Equal(result.Str("id"), body.Str("id"));
    }

    [Fact]
    public async Task GetMine_ReturnsOnlyOwnResults()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var taker = await api.CreateUserAsync();
        var mine = await SubmitAsync(taker, quiz, correct: 2);
        await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 0);

        var body = await api.Client(taker).GetJsonAsync("/api/results/user");

        var ids = body.AsArray().Select(r => r!.Str("id")).ToList();
        Assert.Equal(new[] { mine.Str("id") }, ids);
    }

    [Fact]
    public async Task GetAll_Admin_ReturnsResults()
    {
        var admin = await api.CreateAdminAsync();

        var body = await api.Client(admin).GetJsonAsync("/api/results");

        Assert.IsType<JsonArray>(body);
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task GetById_OtherUser_ReturnsForbidden()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 1);

        await api.Client(await api.CreateUserAsync()).GetJsonAsync($"/api/results/{result.Str("id")}", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetById_Admin_CanReadAnyResult()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 1);

        await api.Client(await api.CreateAdminAsync()).GetJsonAsync($"/api/results/{result.Str("id")}");
    }

    [Fact]
    public async Task GetAll_RegularUser_ReturnsForbidden()
    {
        await api.Client(await api.CreateUserAsync()).GetJsonAsync("/api/results", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Submit_Anonymous_ReturnsUnauthorized()
    {
        var response = await api.Client().PostAsJsonAsync("/api/results", new { quizId = "x", timeTaken = 1, resultAnswers = Array.Empty<object>() });

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    #endregion

    #region Known issues (assert today's behaviour; flip when fixed in the refactor)

    [Fact]
    public async Task Submit_PassingScoreComparedWithPointsNotPercent_KnownIssue()
    {
        // The UI defines passingScore as a percentage (0-100), but the server compares it with points.
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 4); // passingScore = 50
        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 4);     // 100%, 4 points

        Assert.False(result["isPassed"]!.GetValue<bool>());
    }

    #endregion
}
