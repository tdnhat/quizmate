using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class QuizTests(QuizMateApiFactory api)
{
    private static JsonObject AsUpdateRequest(JsonNode quiz, string title)
    {
        var request = quiz.DeepClone().AsObject();
        request["title"] = title;
        request["categoryId"] = TestApi.SeededCategoryId;
        return request;
    }

    #region Happy cases

    [Fact]
    public async Task Create_ValidRequest_IsReadableByIdSlugListAndMyQuizzes()
    {
        var owner = await api.CreateUserAsync();
        var title = $"Findable {Guid.NewGuid():N}"[..24];

        var quiz = await api.CreateQuizAsync(owner, questionCount: 3, title: title);

        var id = quiz.Int("id");
        Assert.Equal(3, quiz["questionCount"]!.GetValue<int>());
        Assert.Equal(owner.Id, quiz["appUser"]!.Int("id"));

        var anonymous = api.Client();
        Assert.Equal(title, (await anonymous.GetJsonAsync($"/api/quizzes/{id}")).Str("title"));
        Assert.Equal(id, (await anonymous.GetJsonAsync($"/api/quizzes/slug/{quiz.Str("slug")}")).Int("id"));

        var search = await anonymous.GetJsonAsync($"/api/quizzes?search={Uri.EscapeDataString(title)}");
        Assert.Contains(id, search["items"]!.AsArray().Select(q => q!.Int("id")));

        var mine = await api.Client(owner).GetJsonAsync("/api/quizzes/my-quizzes");
        Assert.Contains(id, mine["items"]!.AsArray().Select(q => q!.Int("id")));
    }

    [Fact]
    public async Task Create_QuotedCategoryIdAndPascalCaseInput_ReturnsCamelCaseNumericIds()
    {
        var owner = await api.CreateUserAsync();
        var request = JsonNode.Parse(System.Text.Json.JsonSerializer.Serialize(TestApi.QuizRequest()))!.AsObject();
        request.Remove("categoryId");
        request["CategoryId"] = TestApi.SeededCategoryId.ToString(System.Globalization.CultureInfo.InvariantCulture);

        var response = await api.Client(owner).PostAsJsonAsync("/api/quizzes", request);

        var quiz = await response.ShouldHaveStatus(HttpStatusCode.Created);
        Assert.True(quiz.Int("id") > 0);
        Assert.Equal(owner.Id, quiz["appUser"]!.Int("id"));
        Assert.Equal("Literature", quiz.Str("categoryName"));
    }

    [Fact]
    public async Task List_CountsFilteredPublicQuizzesAndSortsBeforePaging()
    {
        var owner = await api.CreateUserAsync();
        var prefix = $"Paging {Guid.NewGuid():N}";
        var medium = await api.CreateQuizAsync(owner, 2, title: $"{prefix} medium");
        var small = await api.CreateQuizAsync(owner, 1, title: $"{prefix} small");
        var large = await api.CreateQuizAsync(owner, 4, title: $"{prefix} large");
        await api.CreateQuizAsync(owner, 6, isPublic: false, title: $"{prefix} private");
        var anonymous = api.Client();
        var search = Uri.EscapeDataString(prefix);
        var url = $"/api/quizzes?search={search}&pageSize=2&sortBy=questionCount&isDescending=true";

        var first = await anonymous.GetJsonAsync(url);
        Assert.Equal(3, first.Int("totalCount"));
        Assert.Equal(1, first.Int("page"));
        Assert.Equal(2, first.Int("pageSize"));
        Assert.Equal(new[] { large.Int("id"), medium.Int("id") }, first["items"]!.AsArray().Select(q => q!.Int("id")));

        var second = await anonymous.GetJsonAsync($"{url}&page=2");
        Assert.Equal(3, second.Int("totalCount"));
        Assert.Equal(small.Int("id"), Assert.Single(second["items"]!.AsArray())!.Int("id"));

        var pastEnd = await anonymous.GetJsonAsync($"{url}&page={int.MaxValue}");
        Assert.Equal(3, pastEnd.Int("totalCount"));
        Assert.Empty(pastEnd["items"]!.AsArray());

        var oldest = await anonymous.GetJsonAsync($"/api/quizzes/category/{TestApi.SeededCategorySlug}?search={search}&pageSize=1&sortBy=createdAt");
        Assert.Equal(3, oldest.Int("totalCount"));
        Assert.Equal(medium.Int("id"), Assert.Single(oldest["items"]!.AsArray())!.Int("id"));

        var mine = await api.Client(owner).GetJsonAsync($"/api/quizzes/my-quizzes?search={search}&pageSize=1");
        Assert.Equal(4, mine.Int("totalCount"));
        Assert.Single(mine["items"]!.AsArray());
    }

    [Fact]
    public async Task List_SearchIsCaseInsensitiveAndEscapesLikeWildcards()
    {
        var owner = await api.CreateUserAsync();
        var token = Guid.NewGuid().ToString("N")[..8];
        var quiz = await api.CreateQuizAsync(owner, title: $"Algebra_{token} 100%");
        var id = quiz.Int("id");
        var anonymous = api.Client();

        var caseInsensitive = await anonymous.GetJsonAsync($"/api/quizzes?search={Uri.EscapeDataString($"algebra_{token.ToUpperInvariant()}")}");
        Assert.Contains(id, caseInsensitive["items"]!.AsArray().Select(q => q!.Int("id")));

        var percentSearch = await anonymous.GetJsonAsync($"/api/quizzes?search={Uri.EscapeDataString($"{token} 100%")}");
        Assert.Contains(id, percentSearch["items"]!.AsArray().Select(q => q!.Int("id")));

        var wildcardOnly = await anonymous.GetJsonAsync("/api/quizzes?search=___");
        Assert.DoesNotContain(id, wildcardOnly["items"]!.AsArray().Select(q => q!.Int("id")));
    }

    [Fact]
    public async Task Update_Owner_ChangesQuizAndKeepsOwner()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);

        var response = await api.Client(owner).PutAsJsonAsync($"/api/quizzes/{quiz.Int("id")}", AsUpdateRequest(quiz, "Edited title"));

        await response.ShouldHaveStatus(HttpStatusCode.OK);
        var reloaded = await api.Client().GetJsonAsync($"/api/quizzes/{quiz.Int("id")}");
        Assert.Equal("Edited title", reloaded.Str("title"));
        Assert.Equal(owner.Id, reloaded["appUser"]!.Int("id"));
    }

    [Fact]
    public async Task Update_Admin_ChangesQuizAndKeepsOriginalOwner()
    {
        var owner = await api.CreateUserAsync();
        var admin = await api.CreateAdminAsync();
        var quiz = await api.CreateQuizAsync(owner);

        var response = await api.Client(admin).PutAsJsonAsync($"/api/quizzes/{quiz.Int("id")}", AsUpdateRequest(quiz, "Moderated"));

        await response.ShouldHaveStatus(HttpStatusCode.OK);
        var reloaded = await api.Client().GetJsonAsync($"/api/quizzes/{quiz.Int("id")}");
        Assert.Equal("Moderated", reloaded.Str("title"));
        Assert.Equal(owner.Id, reloaded["appUser"]!.Int("id"));
    }

    [Fact]
    public async Task Update_ReturnsTheSavedQuiz()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);

        var title = $"Edited {Guid.NewGuid():N}";

        var response = await api.Client(owner).PutAsJsonAsync($"/api/quizzes/{quiz.Int("id")}", AsUpdateRequest(quiz, title));

        var body = await response.ShouldHaveStatus(HttpStatusCode.OK);
        Assert.Equal(title.ToLowerInvariant().Replace(' ', '-'), body.Str("slug"));
        Assert.Equal(owner.Id, body["appUser"]!.Int("id"));
        Assert.Equal(quiz["questions"]!.AsArray().Select(q => q!.Int("id")).Order(), body["questions"]!.AsArray().Select(q => q!.Int("id")).Order());
    }

    [Fact]
    public async Task Update_SameTitle_KeepsTheSlug()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);

        var body = await (await api.Client(owner).PutAsJsonAsync($"/api/quizzes/{quiz.Int("id")}", AsUpdateRequest(quiz, quiz.Str("title"))))
            .ShouldHaveStatus(HttpStatusCode.OK);

        Assert.Equal(quiz.Str("slug"), body.Str("slug"));
    }

    [Fact]
    public async Task Update_ReplacesQuestionsAndAnswers()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner, questionCount: 3);
        var request = AsUpdateRequest(quiz, "Reworked");
        var questions = request["questions"]!.AsArray();
        var kept = questions[0]!;
        kept["text"] = "Changed text?";
        kept["answers"]!.AsArray().Add(new JsonObject { ["id"] = null, ["text"] = "Added", ["isCorrect"] = false, ["explanation"] = "" });
        questions.RemoveAt(2);
        questions.RemoveAt(1);
        questions.Add(new JsonObject
        {
            ["id"] = null, ["text"] = "Brand new?", ["questionType"] = "SingleChoice", ["points"] = 2, ["explanation"] = "",
            ["answers"] = new JsonArray(new JsonObject { ["id"] = null, ["text"] = "Yes", ["isCorrect"] = true, ["explanation"] = "" }),
        });

        await (await api.Client(owner).PutAsJsonAsync($"/api/quizzes/{quiz.Int("id")}", request)).ShouldHaveStatus(HttpStatusCode.OK);

        var reloaded = await api.Client().GetJsonAsync($"/api/quizzes/{quiz.Int("id")}");
        var texts = reloaded["questions"]!.AsArray().ToDictionary(q => q!.Str("text"), q => q!);
        Assert.Equal(2, texts.Count);
        Assert.Equal(kept.Int("id"), texts["Changed text?"].Int("id"));
        Assert.Equal(3, texts["Changed text?"]["answers"]!.AsArray().Count);
        Assert.Single(texts["Brand new?"]["answers"]!.AsArray());
        Assert.Equal(2, reloaded["questionCount"]!.GetValue<int>());
    }

    [Fact]
    public async Task Delete_QuizWithResultsSavesAndLiveSessionAnswers_RemovesEverything()
    {
        var owner = await api.CreateUserAsync("host");
        var player = await api.CreateUserAsync("player");
        var quiz = await api.CreateQuizAsync(owner, questionCount: 1);
        var quizId = quiz.Int("id");
        var question = quiz["questions"]![0]!;
        var correctId = question["answers"]!.AsArray().First(a => a!["isCorrect"]!.GetValue<bool>())!.Int("id");

        await (await api.Client(player).PostAsJsonAsync("/api/results", new
        {
            quizId,
            timeTaken = 10,
            resultAnswers = new[] { new { questionId = question.Int("id"), answerId = correctId } },
        })).ShouldHaveStatus(HttpStatusCode.Created);
        await (await api.Client(player).PostAsync($"/api/saved-quizzes/{quizId}/toggle", null)).ShouldHaveStatus(HttpStatusCode.OK);

        var session = await (await api.Client(owner).PostAsJsonAsync("/api/quiz-sessions", new { quizId })).ShouldHaveStatus(HttpStatusCode.Created);
        var sessionId = session.Int("id");
        await using (var host = await HubClient.ConnectAsync(api, owner))
        await using (var participant = await HubClient.ConnectAsync(api, player))
        {
            await participant.InvokeAsync("JoinSession", sessionId);
            await host.InvokeAsync("StartSession", sessionId);
            await host.InvokeAsync("NextQuestion", sessionId);
            var questionId = (await participant.NextAsync("newQuestion"))[0].GetProperty("questionId").GetInt32();
            await participant.InvokeAsync("SubmitAnswer", sessionId, questionId, correctId, 2);
            await participant.NextAsync("answerResult");
        }

        await (await api.Client(owner).DeleteAsync($"/api/quizzes/{quizId}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        await api.Client().GetJsonAsync($"/api/quizzes/{quizId}", HttpStatusCode.NotFound);
        Assert.Empty((await api.Client(player).GetJsonAsync("/api/saved-quizzes"))["items"]!.AsArray());
    }

    [Fact]
    public async Task Delete_Owner_RemovesQuiz()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);

        await (await api.Client(owner).DeleteAsync($"/api/quizzes/{quiz.Int("id")}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        await api.Client().GetJsonAsync($"/api/quizzes/{quiz.Int("id")}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task AiGenerate_ValidRequest_ReturnsGeneratedQuestions()
    {
        var user = await api.CreateUserAsync();

        var response = await api.Client(user).PostAsJsonAsync("/api/quizzes/ai-generate", new
        {
            title = "Solar system",
            difficulty = "Beginner",
            categoryId = TestApi.SeededCategoryId,
            numQuestions = 4,
            includeExplanations = true,
        });

        var body = await response.ShouldHaveStatus(HttpStatusCode.OK);
        Assert.Equal("Solar system", body.Str("title"));
        Assert.Equal(4, body["questions"]!.AsArray().Count);
        Assert.Equal(TestApi.SeededCategoryId, body.Int("categoryId"));
        Assert.False(body.AsObject().ContainsKey("id"));
        Assert.All(body["questions"]!.AsArray(), question =>
        {
            Assert.False(question!.AsObject().ContainsKey("id"));
            Assert.All(question["answers"]!.AsArray(),
                answer => Assert.False(answer!.AsObject().ContainsKey("id")));
        });
    }

    [Fact]
    public async Task Thumbnail_UploadThenOwnerDestroys_RemovesImage()
    {
        var owner = await api.CreateUserAsync();
        var client = api.Client(owner);
        var upload = await (await client.PostAsync("/api/quizzes/upload-thumbnail", TestApi.PngUpload()))
            .ShouldHaveStatus(HttpStatusCode.OK);
        var url = upload.Str("thumbnailUrl");
        var publicId = Path.GetFileNameWithoutExtension(url);

        await (await client.DeleteAsync($"/api/quizzes/destroy-thumbnail/{publicId}")).ShouldHaveStatus(HttpStatusCode.OK);

        Assert.False(api.Images.Exists(url));
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task Create_Anonymous_ReturnsUnauthorized()
    {
        var response = await api.Client().PostAsJsonAsync("/api/quizzes", TestApi.QuizRequest());

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Update_OtherUser_ReturnsForbiddenAndKeepsQuiz()
    {
        var owner = await api.CreateUserAsync();
        var other = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);

        var response = await api.Client(other).PutAsJsonAsync($"/api/quizzes/{quiz.Int("id")}", AsUpdateRequest(quiz, "Hijacked"));

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.Equal(quiz.Str("title"), (await api.Client().GetJsonAsync($"/api/quizzes/{quiz.Int("id")}")).Str("title"));
    }

    [Fact]
    public async Task Delete_OtherUser_IsRejectedAndKeepsQuiz()
    {
        var owner = await api.CreateUserAsync();
        var other = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);

        var response = await api.Client(other).DeleteAsync($"/api/quizzes/{quiz.Int("id")}");

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        await api.Client().GetJsonAsync($"/api/quizzes/{quiz.Int("id")}");
    }

    [Fact]
    public async Task Writes_UnknownQuiz_ReturnNotFound()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);
        var client = api.Client(owner);

        await (await client.PutAsJsonAsync($"/api/quizzes/{int.MaxValue}", AsUpdateRequest(quiz, "Nope"))).ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await client.DeleteAsync($"/api/quizzes/{int.MaxValue}")).ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GetById_Unknown_ReturnsNotFound()
    {
        await api.Client().GetJsonAsync($"/api/quizzes/{int.MaxValue}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Thumbnail_OtherUserDestroysImageInUse_ReturnsForbiddenAndKeepsImage()
    {
        var owner = await api.CreateUserAsync();
        var other = await api.CreateUserAsync();
        var ownerClient = api.Client(owner);
        var upload = await (await ownerClient.PostAsync("/api/quizzes/upload-thumbnail", TestApi.PngUpload()))
            .ShouldHaveStatus(HttpStatusCode.OK);
        var url = upload.Str("thumbnailUrl");
        var request = JsonNode.Parse(System.Text.Json.JsonSerializer.Serialize(TestApi.QuizRequest()))!.AsObject();
        request["thumbnailUrl"] = url;
        await (await ownerClient.PostAsJsonAsync("/api/quizzes", request)).ShouldHaveStatus(HttpStatusCode.Created);

        var response = await api.Client(other).DeleteAsync($"/api/quizzes/destroy-thumbnail/{Path.GetFileNameWithoutExtension(url)}");

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.True(api.Images.Exists(url));
    }

    #endregion

    [Fact]
    public async Task GetByIdAndSlug_TakeQuizOmitsSolutions()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);
        Assert.Contains(quiz["questions"]![0]!["answers"]!.AsArray(), answer => answer!["isCorrect"]!.GetValue<bool>());

        foreach (var url in new[] { $"/api/quizzes/{quiz.Int("id")}", $"/api/quizzes/slug/{quiz.Str("slug")}" })
        {
            var body = await api.Client().GetJsonAsync(url);
            var questions = body["questions"]!.AsArray();
            Assert.NotEmpty(questions);
            foreach (var item in questions)
            {
                var question = item!.AsObject();
                Assert.False(question.ContainsKey("explanation"));
                var answers = question["answers"]!.AsArray();
                Assert.NotEmpty(answers);
                foreach (var option in answers)
                {
                    var answer = option!.AsObject();
                    Assert.True(answer.Int("id") > 0);
                    Assert.False(answer.ContainsKey("isCorrect"));
                    Assert.False(answer.ContainsKey("explanation"));
                }
            }
        }
    }

    [Fact]
    public async Task Read_PrivateQuizIsAvailableToOwnerAndAdminOnly()
    {
        var owner = await api.CreateUserAsync();
        var admin = await api.CreateAdminAsync();
        var other = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner, isPublic: false);
        var id = quiz.Int("id");

        foreach (var url in new[] { $"/api/quizzes/{id}", $"/api/quizzes/slug/{quiz.Str("slug")}" })
        {
            await api.Client().GetJsonAsync(url, HttpStatusCode.NotFound);
            await api.Client(other).GetJsonAsync(url, HttpStatusCode.NotFound);
            Assert.Equal(id, (await api.Client(owner).GetJsonAsync(url)).Int("id"));
            Assert.Equal(id, (await api.Client(admin).GetJsonAsync(url)).Int("id"));
        }

        var search = Uri.EscapeDataString(quiz.Str("title"));
        foreach (var url in new[] { $"/api/quizzes?search={search}", $"/api/quizzes?search={search}&isPublic=false", $"/api/quizzes/category/{TestApi.SeededCategorySlug}" })
        {
            var list = await api.Client(other).GetJsonAsync(url);
            Assert.DoesNotContain(list["items"]!.AsArray(), item => item!.Int("id") == id);
        }

        var myQuizzes = await api.Client(owner).GetJsonAsync("/api/quizzes/my-quizzes?isPublic=false");
        Assert.Contains(myQuizzes["items"]!.AsArray(), item => item!.Int("id") == id);
    }

    [Fact]
    public async Task ChangeVisibility_PrivateQuizKeepsResultHistoryAndHidesSavedQuiz()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);
        var quizId = quiz.Int("id");
        var player = api.Client(await api.CreateUserAsync());
        var question = quiz["questions"]![0]!;
        var correctAnswer = question["answers"]!.AsArray().First(answer => answer!["isCorrect"]!.GetValue<bool>())!;
        var submission = new
        {
            quizId,
            timeTaken = 10,
            resultAnswers = new[] { new { questionId = question.Int("id"), answerId = correctAnswer.Int("id") } },
        };
        var result = await (await player.PostAsJsonAsync("/api/results", submission)).ShouldHaveStatus(HttpStatusCode.Created);
        await (await player.PostAsync($"/api/saved-quizzes/{quizId}/toggle", null)).ShouldHaveStatus(HttpStatusCode.OK);

        var update = AsUpdateRequest(quiz, quiz.Str("title"));
        update["isPublic"] = false;
        await (await api.Client(owner).PutAsJsonAsync($"/api/quizzes/{quizId}", update)).ShouldHaveStatus(HttpStatusCode.OK);

        await (await player.PostAsJsonAsync("/api/results", submission)).ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await player.PostAsync($"/api/saved-quizzes/{quizId}/toggle", null)).ShouldHaveStatus(HttpStatusCode.NotFound);
        await player.GetJsonAsync($"/api/saved-quizzes/is-saved/{quizId}", HttpStatusCode.NotFound);
        var savedPage = await player.GetJsonAsync("/api/saved-quizzes");
        Assert.Equal(0, savedPage.Int("totalCount"));
        Assert.Empty(savedPage["items"]!.AsArray());

        var review = await player.GetJsonAsync($"/api/results/{result.Int("id")}");
        Assert.Equal(quizId, review["quiz"]!.Int("id"));
        Assert.Contains(review["quiz"]!["questions"]![0]!["answers"]!.AsArray(), answer => answer!["isCorrect"]!.GetValue<bool>());
    }
}
