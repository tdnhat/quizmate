using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using QuizMate.Contracts.Categories.Requests;
using QuizMate.Contracts.Categories.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuizImages.Responses;
using QuizMate.Contracts.Quizzes.Requests;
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
        var client = api.Client(admin);
        var response = await PostCategoryAsync(client, name ?? $"Category {Guid.NewGuid():N}"[..20]);
        var categoryId = (await response.ShouldHaveStatus(HttpStatusCode.Created)).GetValue<int>();
        var url = $"/api/categories/{categoryId}";
        Assert.Equal(url, response.Headers.Location?.AbsolutePath);
        return await client.GetAsync<CategoryResponse>(url);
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
        var body = await api.Client().GetAsync<CategoryResponse>($"/api/categories/by-slug/{TestApi.SeededCategorySlug}");

        Assert.Equal(TestApi.SeededCategoryId, body.Id);
        Assert.Equal("Literature", body.Name);
    }

    [Fact]
    public async Task ToggleFeatured_Admin_FlipsFlag()
    {
        var admin = await api.CreateAdminAsync();
        var category = await CreateCategoryAsync(admin);

        var response = await api.Client(admin).PostAsync($"/api/categories/{category.Id}/toggle-featured", null);

        var categoryId = (await response.ShouldHaveStatus(HttpStatusCode.OK)).GetValue<int>();
        Assert.Equal(category.Id, categoryId);
        var reloaded = await api.Client().GetAsync<CategoryResponse>($"/api/categories/{categoryId}");
        Assert.Equal(!category.IsFeatured, reloaded.IsFeatured);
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
        Assert.Equal(id, (await update.ShouldHaveStatus(HttpStatusCode.OK)).GetValue<int>());
        var reloaded = await client.GetAsync<CategoryResponse>($"/api/categories/{id}");
        Assert.Equal(newName, reloaded.Name);

        await (await client.DeleteAsync($"/api/categories/{id}")).ShouldHaveStatus(HttpStatusCode.NoContent);
        await client.GetJsonAsync($"/api/categories/{id}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Update_SameName_KeepsTheSlug()
    {
        var admin = await api.CreateAdminAsync();
        var category = await CreateCategoryAsync(admin);

        var response = await api.Client(admin).PutAsJsonAsync($"/api/categories/{category.Id}", Rename(category.Name));

        var categoryId = await response.ShouldHaveStatus<int>(HttpStatusCode.OK);
        var reloaded = await api.Client().GetAsync<CategoryResponse>($"/api/categories/{categoryId}");
        Assert.Equal(category.Slug, reloaded.Slug);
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
        await api.Client().GetJsonAsync("/api/categories/by-slug/does-not-exist", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Writes_UnknownCategory_ReturnNotFound()
    {
        var client = api.Client(await api.CreateAdminAsync());

        await (await client.PostAsync("/api/categories/does-not-exist/toggle-featured", null))
            .ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await client.PutAsJsonAsync("/api/categories/does-not-exist", new { name = "Nope", colorPreset = "red", image = "", description = "" }))
            .ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await client.DeleteAsync("/api/categories/does-not-exist")).ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ToggleFeatured_Anonymous_ReturnsUnauthorized()
    {
        var response = await api.Client().PostAsync($"/api/categories/{TestApi.SeededCategoryId}/toggle-featured", null);

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task WriteEndpoints_RegularUser_ReturnForbidden()
    {
        var client = api.Client(await api.CreateUserAsync());

        await (await client.PostAsync($"/api/categories/{TestApi.SeededCategoryId}/toggle-featured", null))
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

        var categoryId = await response.ShouldHaveStatus<int>(HttpStatusCode.Created);
        var category = await api.Client().GetAsync<CategoryResponse>($"/api/categories/{categoryId}");
        Assert.Equal(name, category.Name);
    }

    #endregion

    #region Revised hierarchy, lifecycle, and safe deletion

    [Fact]
    public async Task CreateAndUpdate_Hierarchy_EnforcesMaxDepthOne()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var root = await CreateCategoryAsync(admin, $"Root {Guid.NewGuid():N}"[..18]);

        var childResponse = await client.PostAsJsonAsync("/api/categories", new CreateCategoryRequest
        {
            Name = $"Child {Guid.NewGuid():N}"[..18],
            ParentCategoryId = root.Id,
            DisplayOrder = 2,
            Icon = "code",
        });
        var childId = await childResponse.ShouldHaveStatus<int>(HttpStatusCode.Created);
        var child = await client.GetAsync<CategoryResponse>($"/api/categories/{childId}");
        Assert.Equal(root.Id, child.ParentCategoryId);
        Assert.Equal(root.Name, child.ParentCategoryName);
        Assert.Equal(2, child.DisplayOrder);

        // A third level under a subcategory is rejected.
        var grandChildResponse = await client.PostAsJsonAsync("/api/categories", new CreateCategoryRequest
        {
            Name = $"Grand {Guid.NewGuid():N}"[..18],
            ParentCategoryId = child.Id,
        });
        await grandChildResponse.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task ToggleActive_HidesFromPublicListingAndShowsInAdminManage()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var category = await CreateCategoryAsync(admin);

        var deactivated = await (await client.PostAsync($"/api/categories/{category.Id}/toggle-active", null))
            .ShouldHaveStatus(HttpStatusCode.OK);
        Assert.Equal(2, Assert.IsType<JsonObject>(deactivated).Count);
        Assert.Equal(category.Id, deactivated.Int("id"));
        Assert.False(deactivated["isActive"]!.GetValue<bool>());

        var publicList = await api.Client().GetAsync<List<CategoryResponse>>("/api/categories");
        Assert.DoesNotContain(publicList, item => item.Id == category.Id);
        await api.Client().GetJsonAsync($"/api/categories/{category.Id}", HttpStatusCode.NotFound);

        var managePage = await client.GetAsync<PagingResult<CategoryResponse>>(
            $"/api/categories/management?search={Uri.EscapeDataString(category.Name)}&isActive=false");
        Assert.Contains(managePage.Items, item => item.Id == category.Id && !item.IsActive);
    }

    [Fact]
    public async Task Reorder_Admin_UpdatesDisplayOrder()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var first = await CreateCategoryAsync(admin);
        var second = await CreateCategoryAsync(admin);

        var response = await client.PatchAsJsonAsync("/api/categories/display-order", new ReorderCategoriesRequest
        {
            Items =
            [
                new ReorderCategoriesRequest.CategoryOrderItem { CategoryId = first.Id, DisplayOrder = 50 },
                new ReorderCategoriesRequest.CategoryOrderItem { CategoryId = second.Id, DisplayOrder = 10 },
            ],
        });
        await response.ShouldHaveStatus(HttpStatusCode.NoContent);

        var firstReloaded = await client.GetAsync<CategoryResponse>($"/api/categories/{first.Id}");
        var secondReloaded = await client.GetAsync<CategoryResponse>($"/api/categories/{second.Id}");
        Assert.Equal(50, firstReloaded.DisplayOrder);
        Assert.Equal(10, secondReloaded.DisplayOrder);
    }

    [Fact]
    public async Task Delete_CategoryWithQuizzes_WithoutReassign_ReturnsConflict()
    {
        var admin = await api.CreateAdminAsync();
        var category = await CreateCategoryAsync(admin);
        var quizId = await CreateQuizInCategoryAsync(await api.CreateUserAsync(), category.Id);

        await (await api.Client(admin).DeleteAsync($"/api/categories/{category.Id}"))
            .ShouldHaveStatus(HttpStatusCode.Conflict);

        // Both category and quiz remain untouched.
        await api.Client().GetAsync<CategoryResponse>($"/api/categories/{category.Id}");
        await api.Client().GetAsync<TakeQuizResponse>($"/api/quizzes/{quizId}");
    }

    [Fact]
    public async Task Delete_CategoryReferencedOnlyByPendingQuizDraft_ReassignsDraft()
    {
        var admin = await api.CreateAdminAsync();
        var source = await CreateCategoryAsync(admin);
        var target = await CreateCategoryAsync(admin);
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);
        var ownerClient = api.Client(owner);
        await (await ownerClient.PutAsJsonAsync($"/api/quizzes/{quiz.Id}/draft", new SaveQuizDraftRequest
        {
            Title = quiz.Title,
            CategoryId = source.Id,
        })).ShouldHaveStatus(HttpStatusCode.OK);

        var adminClient = api.Client(admin);
        var categories = await adminClient.GetAsync<PagingResult<CategoryResponse>>($"/api/categories/management?search={Uri.EscapeDataString(source.Name)}");
        Assert.Equal(1, Assert.Single(categories.Items).TotalQuizCount);
        await (await adminClient.DeleteAsync($"/api/categories/{source.Id}")).ShouldHaveStatus(HttpStatusCode.Conflict);
        await (await adminClient.DeleteAsync($"/api/categories/{source.Id}?reassignToCategoryId={target.Id}"))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        var draft = await ownerClient.GetAsync<QuizResponse>($"/api/quizzes/{quiz.Id}/draft");
        var published = await api.Client().GetAsync<TakeQuizResponse>($"/api/quizzes/{quiz.Id}");
        Assert.Equal(target.Id, draft.CategoryId);
        Assert.Equal(quiz.CategoryId, published.CategoryId);
    }

    [Fact]
    public async Task Delete_CategoryWithQuizzes_WithReassign_MovesQuizzesAndDeletesCategory()
    {
        var admin = await api.CreateAdminAsync();
        var source = await CreateCategoryAsync(admin);
        var target = await CreateCategoryAsync(admin);
        var owner = await api.CreateUserAsync();
        var savedQuizId = await CreateQuizInCategoryAsync(owner, source.Id);
        var hostedQuizId = await CreateQuizInCategoryAsync(owner, source.Id);
        var ownerClient = api.Client(owner);
        await (await ownerClient.PostAsync($"/api/saved-quizzes/{savedQuizId}/toggle", null)).ShouldHaveStatus(HttpStatusCode.OK);
        await (await ownerClient.PostAsJsonAsync("/api/quiz-sessions", new { quizId = hostedQuizId })).ShouldHaveStatus(HttpStatusCode.Created);

        await (await api.Client(admin).DeleteAsync($"/api/categories/{source.Id}?reassignToCategoryId={target.Id}"))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        await api.Client(admin).GetJsonAsync($"/api/categories/{source.Id}", HttpStatusCode.NotFound);
        var movedSaved = await ownerClient.GetAsync<TakeQuizResponse>($"/api/quizzes/{savedQuizId}");
        var movedHosted = await ownerClient.GetAsync<TakeQuizResponse>($"/api/quizzes/{hostedQuizId}");
        Assert.Equal(target.Id, movedSaved.CategoryId);
        Assert.Equal(target.Id, movedHosted.CategoryId);
    }

    [Fact]
    public async Task Delete_CategoryWithSubcategories_ReturnsConflict()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var parent = await CreateCategoryAsync(admin);
        await (await client.PostAsJsonAsync("/api/categories", new CreateCategoryRequest
        {
            Name = $"Sub {Guid.NewGuid():N}"[..18],
            ParentCategoryId = parent.Id,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        await (await client.DeleteAsync($"/api/categories/{parent.Id}"))
            .ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Delete_Quiz_CleansUpOnlyUnreferencedQuestionImages()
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
        var quizId = await (await client.PostAsJsonAsync("/api/quizzes", deleted))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);

        var retained = JsonSerializer.SerializeToNode(TestApi.QuizRequest())!.AsObject();
        retained["thumbnailUrl"] = sharedImage;
        await (await client.PostAsJsonAsync("/api/quizzes", retained)).ShouldHaveStatus(HttpStatusCode.Created);

        await (await client.DeleteAsync($"/api/quizzes/{quizId}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        Assert.False(api.Images.Exists(retiredImage));
        Assert.True(api.Images.Exists(sharedImage));

        async Task<string> UploadQuestionImageAsync()
        {
            using var file = TestApi.PngUpload();
            var response = await client.PostAsync("/api/quizzes/question-images", file);
            return (await response.ShouldHaveStatus<ThumbnailResponse>(HttpStatusCode.OK)).ThumbnailUrl;
        }
    }

    private async Task<int> CreateQuizInCategoryAsync(TestUser owner, int categoryId)
    {
        var request = JsonSerializer.SerializeToNode(TestApi.QuizRequest())!;
        request["categoryId"] = categoryId;
        var response = await api.Client(owner).PostAsJsonAsync("/api/quizzes", request);
        return await response.ShouldHaveStatus<int>(HttpStatusCode.Created);
    }

    #endregion
}
