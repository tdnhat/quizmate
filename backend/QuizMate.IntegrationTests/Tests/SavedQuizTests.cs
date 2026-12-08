using System.Net;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class SavedQuizTests(QuizMateApiFactory api)
{
    [Fact]
    public async Task Toggle_SavesThenUnsaves()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var client = api.Client(await api.CreateUserAsync());
        var id = quiz.Str("id");

        var saved = await (await client.PostAsync($"/api/saved-quizzes/{id}/toggle", null)).ShouldHaveStatus(HttpStatusCode.OK);
        Assert.True(saved["isSaved"]!.GetValue<bool>());
        Assert.True((await client.GetJsonAsync($"/api/saved-quizzes/is-saved/{id}"))["isSaved"]!.GetValue<bool>());
        Assert.Contains(id, (await client.GetJsonAsync("/api/saved-quizzes")).AsArray().Select(q => q!.Str("id")));

        var unsaved = await (await client.PostAsync($"/api/saved-quizzes/{id}/toggle", null)).ShouldHaveStatus(HttpStatusCode.OK);
        Assert.False(unsaved["isSaved"]!.GetValue<bool>());
        Assert.DoesNotContain(id, (await client.GetJsonAsync("/api/saved-quizzes")).AsArray().Select(q => q!.Str("id")));
    }

    [Fact]
    public async Task List_ReturnsQuizSummaries()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);
        var client = api.Client(await api.CreateUserAsync());
        await (await client.PostAsync($"/api/saved-quizzes/{quiz.Str("id")}/toggle", null)).ShouldHaveStatus(HttpStatusCode.OK);

        var summary = (await client.GetJsonAsync("/api/saved-quizzes")).AsArray().Single()!;

        Assert.Equal(quiz.Str("title"), summary.Str("title"));
        Assert.Equal(quiz["questionCount"]!.GetValue<int>(), summary["questionCount"]!.GetValue<int>());
        Assert.Equal(quiz.Str("categoryName"), summary.Str("categoryName"));
        Assert.Equal(owner.UserName, summary["appUser"]!.Str("userName"));
    }

    [Fact]
    public async Task IsSaved_UnknownQuiz_ReturnsNotFound()
    {
        await api.Client(await api.CreateUserAsync()).GetJsonAsync($"/api/saved-quizzes/is-saved/{Guid.NewGuid()}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task List_IsPerUser()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var saver = api.Client(await api.CreateUserAsync());
        await (await saver.PostAsync($"/api/saved-quizzes/{quiz.Str("id")}/toggle", null)).ShouldHaveStatus(HttpStatusCode.OK);

        var otherList = await api.Client(await api.CreateUserAsync()).GetJsonAsync("/api/saved-quizzes");

        Assert.Empty(otherList.AsArray());
    }

    [Fact]
    public async Task Toggle_UnknownQuiz_ReturnsNotFound()
    {
        var response = await api.Client(await api.CreateUserAsync()).PostAsync($"/api/saved-quizzes/{Guid.NewGuid()}/toggle", null);

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task List_Anonymous_ReturnsUnauthorized()
    {
        await api.Client().GetJsonAsync("/api/saved-quizzes", HttpStatusCode.Unauthorized);
    }
}
