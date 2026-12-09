using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using QuizMate.Contracts.Categories.Requests;
using QuizMate.Contracts.Categories.Responses;
using QuizMate.Contracts.QuizImages.Responses;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class CategoryTests(QuizMateApiFactory api)
{
    private static Task<HttpResponseMessage> PostCategoryAsync(HttpClient client, string name) =>
        client.PostAsJsonAsync("/api/categories", new CreateCategoryRequest
        {
            Name = name,
            Description = "Created by a test",
            ColorPreset = "blue",
        });

    private static UpdateCategoryRequest Rename(string name) => new()
    {
        Name = name,
        ColorPreset = "red",
        Image = "",
        Description = "Updated",
    };

    private async Task<CategoryResponse> CreateCategoryAsync(TestUser admin, string? name = null)
    {
        var response = await PostCategoryAsync(api.Client(admin), name ?? $"Category {Guid.NewGuid():N}"[..20]);
        return await response.ShouldHaveStatus<CategoryResponse>(HttpStatusCode.Created);
    }

    #region Happy cases

    [Fact]
    public async Task GetAll_Anonymous_ReturnsSeededCategories()
    {
        var body = await api.Client().GetAsync<List<CategoryResponse>>("/api/categories");

        var ids = body.Select(category => category.Id).ToList();
        Assert.True(ids.Count >= 20, $"Expected the seeded categories, got {ids.Count}");
        Assert.Contains(TestApi.SeededCategoryId, ids);
    }

    [Theory]
    [InlineData("/api/categories/featured")]
    [InlineData("/api/categories/popular")]
    [InlineData("/api/categories/recently-added")]
    public async Task Lists_Anonymous_ReturnArrays(string url)
    {
        var body = await api.Client().GetAsync<List<CategoryResponse>>(url);

        Assert.All(body, category => Assert.NotEqual(0, category.Id));
    }

    [Fact]
    public async Task GetBySlug_SeededCategory_ReturnsCategory()
    {
        var body = await api.Client().GetAsync<CategoryResponse>($"/api/categories/slug/{TestApi.SeededCategorySlug}");

        Assert.Equal(TestApi.SeededCategoryId, body.Id);
        Assert.Equal("Literature", body.Name);
    }

    [Fact]
    public async Task ToggleFeatured_Admin_FlipsFlag()
    {
        var admin = await api.CreateAdminAsync();
        var category = await CreateCategoryAsync(admin);

        var response = await api.Client(admin).PostAsync($"/api/categories/toggle-featured/{category.Id}", null);

        var body = await response.ShouldHaveStatus<CategoryResponse>(HttpStatusCode.OK);
        Assert.Equal(!category.IsFeatured, body.IsFeatured);
    }

    [Fact]
    public async Task CreateUpdateDelete_Admin_Succeeds()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var category = await CreateCategoryAsync(admin);
        var id = category.Id;

        var newName = $"Renamed {Guid.NewGuid():N}"[..20];

        var update = await client.PutAsJsonAsync($"/api/categories/{id}", Rename(newName));
        Assert.Equal(newName, (await update.ShouldHaveStatus<CategoryResponse>(HttpStatusCode.OK)).Name);

        await (await client.DeleteAsync($"/api/categories/{id}")).ShouldHaveStatus(HttpStatusCode.NoContent);
        await client.GetJsonAsync($"/api/categories/{id}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Update_SameName_KeepsTheSlug()
    {
        var admin = await api.CreateAdminAsync();
        var category = await CreateCategoryAsync(admin);

        var response = await api.Client(admin).PutAsJsonAsync($"/api/categories/{category.Id}", Rename(category.Name));

        Assert.Equal(category.Slug, (await response.ShouldHaveStatus<CategoryResponse>(HttpStatusCode.OK)).Slug);
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task Create_NameWithTakenSlug_ReturnsConflict()
    {
        var admin = await api.CreateAdminAsync();
        var existing = await CreateCategoryAsync(admin);

        // A different name that slugs the same way still collides
        var response = await PostCategoryAsync(api.Client(admin), existing.Name.ToUpperInvariant());

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Update_NameWithTakenSlug_ReturnsConflictAndKeepsCategory()
    {
        var admin = await api.CreateAdminAsync();
        var existing = await CreateCategoryAsync(admin);
        var category = await CreateCategoryAsync(admin);

        var response = await api.Client(admin).PutAsJsonAsync($"/api/categories/{category.Id}", Rename(existing.Name));

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
        Assert.Equal(category.Name, (await api.Client().GetAsync<CategoryResponse>($"/api/categories/{category.Id}")).Name);
    }

    [Fact]
    public async Task Create_ConcurrentSameName_CreatesOneCategory()
    {
        var client = api.Client(await api.CreateAdminAsync());
        var name = $"Race {Guid.NewGuid():N}"[..20];

        var responses = await Task.WhenAll(Enumerable.Range(0, 4).Select(_ => PostCategoryAsync(client, name)));

        // The pre-check or ux_categories_slug rejects every request but one
        Assert.Single(responses, response => response.StatusCode == HttpStatusCode.Created);
        Assert.All(responses.Where(response => response.StatusCode != HttpStatusCode.Created),
            response => Assert.Equal(HttpStatusCode.Conflict, response.StatusCode));
    }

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

    #region Validation cases

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public async Task Create_BlankName_ReturnsValidationProblem(string name)
    {
        var response = await PostCategoryAsync(api.Client(await api.CreateAdminAsync()), name);

        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]?["Name"]);
    }

    [Fact]
    public async Task Create_MissingName_ReturnsValidationProblem()
    {
        var response = await api.Client(await api.CreateAdminAsync()).PostAsJsonAsync("/api/categories", new { colorPreset = "blue" });

        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]?["Name"]);
    }

    [Fact]
    public async Task Create_NameTooLong_ReturnsValidationProblem()
    {
        var response = await PostCategoryAsync(api.Client(await api.CreateAdminAsync()), new string('a', 101));

        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]?["Name"]);
    }

    [Fact]
    public async Task Create_NameWithoutLetterOrDigit_ReturnsBadRequest()
    {
        // Passes the request checks but would give an empty slug; the entity rejects it
        var response = await PostCategoryAsync(api.Client(await api.CreateAdminAsync()), "!!!");

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Update_NameWithoutLetterOrDigit_ReturnsBadRequestAndKeepsCategory()
    {
        var admin = await api.CreateAdminAsync();
        var category = await CreateCategoryAsync(admin);

        var response = await api.Client(admin).PutAsJsonAsync($"/api/categories/{category.Id}", Rename("???"));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.Equal(category.Name, (await api.Client().GetAsync<CategoryResponse>($"/api/categories/{category.Id}")).Name);
    }

    [Fact]
    public async Task Create_PaddedName_StoresTrimmedName()
    {
        var name = $"Padded {Guid.NewGuid():N}"[..20];

        var response = await PostCategoryAsync(api.Client(await api.CreateAdminAsync()), $"  {name}  ");

        Assert.Equal(name, (await response.ShouldHaveStatus<CategoryResponse>(HttpStatusCode.Created)).Name);
    }

    #endregion

    #region Deleting a category with quizzes

    // Deleting a category deletes its quizzes with everything that references them (finding C3).

    [Fact]
    public async Task Delete_CategoryWithQuizzes_DeletesItsQuizzes()
    {
        var admin = await api.CreateAdminAsync();
        var category = await CreateCategoryAsync(admin);
        var quiz = await CreateQuizInCategoryAsync(await api.CreateUserAsync(), category.Id);

        await (await api.Client(admin).DeleteAsync($"/api/categories/{category.Id}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        await api.Client(admin).GetJsonAsync($"/api/quizzes/{quiz.Id}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Delete_CategoryWithReferencedQuizzes_DeletesQuizzesAndTheirReferences()
    {
        var admin = await api.CreateAdminAsync();
        var category = await CreateCategoryAsync(admin);
        var owner = await api.CreateUserAsync();
        var saved = await CreateQuizInCategoryAsync(owner, category.Id);
        var hosted = await CreateQuizInCategoryAsync(owner, category.Id);
        var other = await api.CreateQuizAsync(owner);
        var ownerClient = api.Client(owner);
        await (await ownerClient.PostAsync($"/api/saved-quizzes/{saved.Id}/toggle", null)).ShouldHaveStatus(HttpStatusCode.OK);
        await (await ownerClient.PostAsJsonAsync("/api/quiz-sessions", new { quizId = hosted.Id })).ShouldHaveStatus(HttpStatusCode.Created);

        await (await api.Client(admin).DeleteAsync($"/api/categories/{category.Id}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        await api.Client(admin).GetJsonAsync($"/api/categories/{category.Id}", HttpStatusCode.NotFound);
        await api.Client(admin).GetJsonAsync($"/api/quizzes/{saved.Id}", HttpStatusCode.NotFound);
        await api.Client(admin).GetJsonAsync($"/api/quizzes/{hosted.Id}", HttpStatusCode.NotFound);
        await ownerClient.GetJsonAsync($"/api/saved-quizzes/is-saved/{saved.Id}", HttpStatusCode.NotFound);
        // Quizzes in other categories stay
        await ownerClient.GetAsync<TakeQuizResponse>($"/api/quizzes/{other.Id}");
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Delete_QuizOrCategory_CleansUpOnlyUnreferencedQuestionImages(bool deleteCategory)
    {
        var admin = await api.CreateAdminAsync();
        var owner = await api.CreateUserAsync();
        var category = await CreateCategoryAsync(admin);
        var client = api.Client(owner);
        var retiredImage = await UploadQuestionImageAsync();
        var sharedImage = await UploadQuestionImageAsync();

        var deleted = JsonSerializer.SerializeToNode(TestApi.QuizRequest())!.AsObject();
        deleted["categoryId"] = category.Id;
        deleted["questions"]![0]!["imageUrl"] = retiredImage;
        deleted["questions"]![1]!["imageUrl"] = sharedImage;
        var quiz = await (await client.PostAsJsonAsync("/api/quizzes", deleted))
            .ShouldHaveStatus<QuizResponse>(HttpStatusCode.Created);

        var retained = JsonSerializer.SerializeToNode(TestApi.QuizRequest())!.AsObject();
        retained["thumbnailUrl"] = sharedImage;
        await (await client.PostAsJsonAsync("/api/quizzes", retained)).ShouldHaveStatus(HttpStatusCode.Created);

        var deleteResponse = deleteCategory
            ? await api.Client(admin).DeleteAsync($"/api/categories/{category.Id}")
            : await client.DeleteAsync($"/api/quizzes/{quiz.Id}");
        await deleteResponse.ShouldHaveStatus(HttpStatusCode.NoContent);

        Assert.False(api.Images.Exists(retiredImage));
        Assert.True(api.Images.Exists(sharedImage));

        async Task<string> UploadQuestionImageAsync()
        {
            using var file = TestApi.PngUpload();
            var response = await client.PostAsync("/api/quizzes/upload-question-image", file);
            return (await response.ShouldHaveStatus<ThumbnailResponse>(HttpStatusCode.OK)).ThumbnailUrl;
        }
    }

    private async Task<QuizResponse> CreateQuizInCategoryAsync(TestUser owner, int categoryId)
    {
        var request = JsonSerializer.SerializeToNode(TestApi.QuizRequest())!;
        request["categoryId"] = categoryId;
        var response = await api.Client(owner).PostAsJsonAsync("/api/quizzes", request);
        return await response.ShouldHaveStatus<QuizResponse>(HttpStatusCode.Created);
    }

    #endregion
}
