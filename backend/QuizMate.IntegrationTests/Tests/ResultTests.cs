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
        var questions = (await api.Client().GetJsonAsync($"/api/quizzes/{quiz.Int("id")}"))["questions"]!.AsArray();
        var answers = questions.Select((q, i) => new
        {
            questionId = q!.Int("id"),
            answerId = q["answers"]!.AsArray()
                .First(a => a!["isCorrect"]!.GetValue<bool>() == i < correct)!.Int("id"),
        }).ToArray();

        var response = await api.Client(taker).PostAsJsonAsync("/api/results", new
        {
            quizId = quiz.Int("id"),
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
        Assert.Equal(taker.Id, result.Int("appUserId"));
        Assert.Equal(quiz.Int("id"), result["quiz"]!.Int("id"));
        Assert.Equal(4, result["quiz"]!["questions"]!.AsArray().Count);
        Assert.Equal(4, result["resultAnswers"]!.AsArray().Count);
    }

    [Fact]
    public async Task Submit_CountsTheCompletionOnTheQuiz()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());

        await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 1);

        var after = await api.Client().GetJsonAsync($"/api/quizzes/{quiz.Int("id")}");
        Assert.Equal(quiz["completions"]!.GetValue<int>() + 1, after["completions"]!.GetValue<int>());
    }

    [Theory]
    [InlineData(4, true)]  // 100%
    [InlineData(2, true)]  // 50% meets the 50% passing score
    [InlineData(1, false)] // 25%
    public async Task Submit_PassingScoreIsAPercentage(int correct, bool expectedPassed)
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 4); // passingScore = 50

        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, correct);

        Assert.Equal(expectedPassed, result["isPassed"]!.GetValue<bool>());
    }

    [Fact]
    public async Task GetById_Taker_ReturnsResult()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var taker = await api.CreateUserAsync();
        var result = await SubmitAsync(taker, quiz, correct: 1);

        var body = await api.Client(taker).GetJsonAsync($"/api/results/{result.Int("id")}");

        Assert.Equal(result.Int("id"), body.Int("id"));
    }

    [Fact]
    public async Task GetMine_ReturnsOnlyOwnResults()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var taker = await api.CreateUserAsync();
        var mine = await SubmitAsync(taker, quiz, correct: 2);
        await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 0);

        var body = await api.Client(taker).GetJsonAsync("/api/results/user");

        var ids = body.AsArray().Select(r => r!.Int("id")).ToList();
        Assert.Equal(new[] { mine.Int("id") }, ids);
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

        await api.Client(await api.CreateUserAsync()).GetJsonAsync($"/api/results/{result.Int("id")}", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetById_Admin_CanReadAnyResult()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 1);

        await api.Client(await api.CreateAdminAsync()).GetJsonAsync($"/api/results/{result.Int("id")}");
    }

    [Fact]
    public async Task GetAll_RegularUser_ReturnsForbidden()
    {
        await api.Client(await api.CreateUserAsync()).GetJsonAsync("/api/results", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Submit_UnknownQuiz_ReturnsNotFound()
    {
        var response = await api.Client(await api.CreateUserAsync()).PostAsJsonAsync("/api/results",
            new { quizId = int.MaxValue, timeTaken = 1, resultAnswers = Array.Empty<object>() });

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GetById_Unknown_ReturnsNotFound()
    {
        await api.Client(await api.CreateUserAsync()).GetJsonAsync($"/api/results/{int.MaxValue}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GetById_LegacyGuidLink_ReturnsNotFound()
    {
        await api.Client(await api.CreateUserAsync()).GetJsonAsync(
            $"/api/results/{Guid.NewGuid()}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Submit_Anonymous_ReturnsUnauthorized()
    {
        var response = await api.Client().PostAsJsonAsync("/api/results", new { quizId = "x", timeTaken = 1, resultAnswers = Array.Empty<object>() });

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    #endregion
}
