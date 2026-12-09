using System.Net;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.SavedQuizzes.Responses;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class SavedQuizTests(QuizMateApiFactory api)
{
    private static async Task<SavedQuizStatusResponse> ToggleAsync(HttpClient client, int quizId) =>
        await (await client.PostAsync($"/api/saved-quizzes/{quizId}/toggle", null)).ShouldHaveStatus<SavedQuizStatusResponse>(HttpStatusCode.OK);

    private static Task<PagingResult<QuizSummaryResponse>> ListAsync(HttpClient client, string query = "") =>
        client.GetAsync<PagingResult<QuizSummaryResponse>>($"/api/saved-quizzes{query}");

    #region Happy cases

    [Fact]
    public async Task Toggle_SavesThenUnsaves()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var client = api.Client(await api.CreateUserAsync());

        Assert.True((await ToggleAsync(client, quiz.Id)).IsSaved);
        Assert.True((await client.GetAsync<SavedQuizStatusResponse>($"/api/saved-quizzes/is-saved/{quiz.Id}")).IsSaved);
        Assert.Contains(quiz.Id, (await ListAsync(client)).Items.Select(summary => summary.Id));

        Assert.False((await ToggleAsync(client, quiz.Id)).IsSaved);
        Assert.DoesNotContain(quiz.Id, (await ListAsync(client)).Items.Select(summary => summary.Id));
    }

    [Fact]
    public async Task List_ReturnsQuizSummaries()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);
        var client = api.Client(await api.CreateUserAsync());
        await ToggleAsync(client, quiz.Id);

        var page = await ListAsync(client, "?pageSize=1");

        Assert.Equal(1, page.TotalCount);
        var summary = Assert.Single(page.Items);
        Assert.Equal(quiz.Title, summary.Title);
        Assert.Equal(quiz.QuestionCount, summary.QuestionCount);
        Assert.Equal(quiz.CategoryName, summary.CategoryName);
        Assert.Equal(owner.UserName, summary.AppUser.UserName);
    }

    [Fact]
    public async Task List_IsPerUser()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        await ToggleAsync(api.Client(await api.CreateUserAsync()), quiz.Id);

        var otherList = await ListAsync(api.Client(await api.CreateUserAsync()));

        Assert.Equal(0, otherList.TotalCount);
        Assert.Empty(otherList.Items);
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task IsSaved_UnknownQuiz_ReturnsNotFound()
    {
        await api.Client(await api.CreateUserAsync()).GetJsonAsync($"/api/saved-quizzes/is-saved/{int.MaxValue}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Toggle_UnknownQuiz_ReturnsNotFound()
    {
        var response = await api.Client(await api.CreateUserAsync()).PostAsync($"/api/saved-quizzes/{int.MaxValue}/toggle", null);

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task List_Anonymous_ReturnsUnauthorized()
    {
        await api.Client().GetJsonAsync("/api/saved-quizzes", HttpStatusCode.Unauthorized);
    }

    #endregion
}
