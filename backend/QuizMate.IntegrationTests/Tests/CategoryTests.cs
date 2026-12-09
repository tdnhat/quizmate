using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class CategoryTests(QuizMateApiFactory api)
{
    private async Task<JsonNode> CreateCategoryAsync(TestUser admin)
    {
        var response = await api.Client(admin).PostAsJsonAsync("/api/categories", new
        {
            name = $"Category {Guid.NewGuid():N}"[..20],
            description = "Created by a test",
            colorPreset = "blue",
        });
        return await response.ShouldHaveStatus(HttpStatusCode.Created);
    }

    #region Happy cases

    [Fact]
    public async Task GetAll_Anonymous_ReturnsSeededCategories()
    {
        var body = await api.Client().GetJsonAsync("/api/categories");

        var ids = body.AsArray().Select(c => c!.Int("id")).ToList();
        Assert.True(ids.Count >= 20, $"Expected the seeded categories, got {ids.Count}");
        Assert.Contains(TestApi.SeededCategoryId, ids);
    }

    [Theory]
    [InlineData("/api/categories/featured")]
    [InlineData("/api/categories/popular")]
    [InlineData("/api/categories/recently-added")]
    public async Task Lists_Anonymous_ReturnArrays(string url)
    {
        var body = await api.Client().GetJsonAsync(url);

        Assert.IsType<JsonArray>(body);
    }

    [Fact]
    public async Task GetBySlug_SeededCategory_ReturnsCategory()
    {
        var body = await api.Client().GetJsonAsync($"/api/categories/slug/{TestApi.SeededCategorySlug}");

        Assert.Equal(TestApi.SeededCategoryId, body.Int("id"));
        Assert.Equal("Literature", body.Str("name"));
    }

    [Fact]
    public async Task ToggleFeatured_Admin_FlipsFlag()
    {
        var admin = await api.CreateAdminAsync();
        var category = await CreateCategoryAsync(admin);
        var before = category["isFeatured"]!.GetValue<bool>();

        var response = await api.Client(admin).PostAsync($"/api/categories/toggle-featured/{category.Int("id")}", null);

        var body = await response.ShouldHaveStatus(HttpStatusCode.OK);
        Assert.Equal(!before, body["isFeatured"]!.GetValue<bool>());
    }

    [Fact]
    public async Task CreateUpdateDelete_Admin_Succeeds()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var category = await CreateCategoryAsync(admin);
        var id = category.Int("id");

        var update = await client.PutAsJsonAsync($"/api/categories/{id}", new
        {
            name = "Renamed category",
            colorPreset = "red",
            image = "",
            description = "Updated",
        });
        Assert.Equal("Renamed category", (await update.ShouldHaveStatus(HttpStatusCode.OK)).Str("name"));

        await (await client.DeleteAsync($"/api/categories/{id}")).ShouldHaveStatus(HttpStatusCode.NoContent);
        await client.GetJsonAsync($"/api/categories/{id}", HttpStatusCode.NotFound);
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task GetBySlug_Unknown_ReturnsNotFound()
    {
        await api.Client().GetJsonAsync("/api/categories/slug/does-not-exist", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Writes_UnknownCategory_ReturnNotFound()
    {
        var client = api.Client(await api.CreateAdminAsync());

        await (await client.PostAsync("/api/categories/toggle-featured/does-not-exist", null))
            .ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await client.PutAsJsonAsync("/api/categories/does-not-exist", new { name = "Nope", colorPreset = "red", image = "", description = "" }))
            .ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await client.DeleteAsync("/api/categories/does-not-exist")).ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ToggleFeatured_Anonymous_ReturnsUnauthorized()
    {
        var response = await api.Client().PostAsync($"/api/categories/toggle-featured/{TestApi.SeededCategoryId}", null);

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task WriteEndpoints_RegularUser_ReturnForbidden()
    {
        var client = api.Client(await api.CreateUserAsync());

        await (await client.PostAsync($"/api/categories/toggle-featured/{TestApi.SeededCategoryId}", null))
            .ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PostAsJsonAsync("/api/categories", new { name = "Nope" }))
            .ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PutAsJsonAsync($"/api/categories/{TestApi.SeededCategoryId}", new { name = "Nope" }))
            .ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.DeleteAsync($"/api/categories/{TestApi.SeededCategoryId}"))
            .ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    #endregion

    #region Known issues

    // Deleting a category that still has quizzes is not a deliberate rule yet. The required Quizzes.CategoryId
    // foreign key cascades, so the delete removes every quiz in the category, or fails with 500 when a quiz is
    // referenced through a NoAction key (saves, live sessions). Refactoring guidelines finding C3 replaces both
    // with a rule; update these tests in that change.

    [Fact]
    public async Task Delete_CategoryWithQuizzes_DeletesItsQuizzes_KnownIssue()
    {
        var admin = await api.CreateAdminAsync();
        var category = await CreateCategoryAsync(admin);
        var quiz = await CreateQuizInCategoryAsync(await api.CreateUserAsync(), category.Int("id"));

        await (await api.Client(admin).DeleteAsync($"/api/categories/{category.Int("id")}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        await api.Client(admin).GetJsonAsync($"/api/quizzes/{quiz.Int("id")}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Delete_CategoryWithSavedQuiz_ReturnsServerError_KnownIssue()
    {
        var admin = await api.CreateAdminAsync();
        var category = await CreateCategoryAsync(admin);
        var owner = await api.CreateUserAsync();
        var quiz = await CreateQuizInCategoryAsync(owner, category.Int("id"));
        await (await api.Client(owner).PostAsync($"/api/saved-quizzes/{quiz.Int("id")}/toggle", null)).ShouldHaveStatus(HttpStatusCode.OK);

        var response = await api.Client(admin).DeleteAsync($"/api/categories/{category.Int("id")}");

        await response.ShouldHaveStatus(HttpStatusCode.InternalServerError);
        await api.Client(admin).GetJsonAsync($"/api/categories/{category.Int("id")}");
        await api.Client(owner).GetJsonAsync($"/api/quizzes/{quiz.Int("id")}");
    }

    private async Task<JsonNode> CreateQuizInCategoryAsync(TestUser owner, int categoryId)
    {
        var request = JsonSerializer.SerializeToNode(TestApi.QuizRequest())!;
        request["categoryId"] = categoryId;
        var response = await api.Client(owner).PostAsJsonAsync("/api/quizzes", request);
        return await response.ShouldHaveStatus(HttpStatusCode.Created);
    }

    #endregion
}
