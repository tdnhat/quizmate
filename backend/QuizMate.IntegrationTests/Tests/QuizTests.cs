using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using Hangfire;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using QuizMate.Application.Quizzes.Jobs;
using QuizMate.Application.Quizzes.Policies;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuizGeneration.Requests;
using QuizMate.Contracts.QuizImages.Responses;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;
using QuizMate.Contracts.SavedQuizzes.Responses;
using QuizMate.Infrastructure.Data;
using QuizMate.IntegrationTests.Infrastructure;
using QuizMate.Domain.Enums;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class QuizTests(QuizMateApiFactory api)
{
    /// <summary>The quiz as the edit form sends it back, with a new title.</summary>
    private static UpdateQuizRequest AsUpdateRequest(QuizResponse quiz, string title) => new()
    {
        Title = title,
        Description = quiz.Description,
        SubjectId = TestApi.SeededSubjectId,
        ThumbnailUrl = quiz.Thumbnail,
        TimeMinutes = quiz.TimeMinutes,
        Difficulty = quiz.Difficulty,
        PassingScore = quiz.PassingScore,
        IsPublic = quiz.IsPublic,
        Tags = quiz.Tags,
        Questions = quiz.Questions.Select(question => new UpdateQuestionRequest
        {
            Id = question.Id,
            Text = question.Text,
            QuestionType = question.QuestionType,
            Points = question.Points,
            ImageUrl = question.ImageUrl,
            Explanation = question.Explanation,
            Answers = question.Answers.Select(answer => new UpdateAnswerRequest
            {
                Id = answer.Id,
                Text = answer.Text,
                IsCorrect = answer.IsCorrect,
                Explanation = answer.Explanation,
            }).ToList(),
        }).ToList(),
    };

    private static Task<TakeQuizResponse> GetQuizAsync(HttpClient client, int quizId) =>
        client.GetAsync<TakeQuizResponse>($"/api/quizzes/{quizId}");

    private static async Task<List<int>> ListIdsAsync(HttpClient client, string url) =>
        (await client.GetAsync<PagingResult<QuizSummaryResponse>>(url)).Items.Select(summary => summary.Id).ToList();

    private async Task<SubmitResultRequest> CorrectResultRequestAsync(QuizResponse quiz) => new()
    {
        QuizId = quiz.Id,
        TimeTaken = 10,
        ResultAnswers = (await api.GetPublishedQuestionsAsync(quiz)).Select(question => new SubmitResultAnswerRequest
        {
            QuestionId = question.Id,
            AnswerId = question.Answers.First(answer => answer.IsCorrect).Id,
        }).ToList(),
    };

    [Fact]
    public async Task StudioExam_RestrictsAccessAndConcurrentAttemptsAndRedactsAnswers()
    {
        var owner = await api.CreateUserAsync();
        var student = api.Client(await api.CreateUserAsync());
        var quiz = await api.CreateQuizAsync(owner);
        var update = AsUpdateRequest(quiz, "Studio exam");
        var author = api.Client(owner);
        update.ExamSettings = new(MaxAttempts: 1);
        await (await author.PutAsJsonAsync($"/api/quizzes/{quiz.Id}", update)).ShouldHaveStatus(HttpStatusCode.BadRequest);
        update.ExamSettings = new(MaxAttempts: 1, RequireLogin: true, ShuffleQuestions: true, AnswerRelease: "never", EstimatedDifficulty: 6.5m, ExpectedCompletion: 82);
        await (await author.PutAsJsonAsync($"/api/quizzes/{quiz.Id}", update)).ShouldHaveStatus(HttpStatusCode.OK);
        var draft = await author.GetAsync<QuizResponse>($"/api/quizzes/{quiz.Id}/draft");
        Assert.Equal(update.ExamSettings, draft.ExamSettings);
        var anonymous = await GetQuizAsync(api.Client(), quiz.Id);
        Assert.Equal("login", anonymous.AccessBlock);
        Assert.Empty(anonymous.Questions);
        Assert.NotEmpty((await GetQuizAsync(student, quiz.Id)).Questions);
        var request = await CorrectResultRequestAsync(draft);
        var pair = await Task.WhenAll(student.PostAsJsonAsync("/api/results", request), student.PostAsJsonAsync("/api/results", request));
        var id = await pair.Single(r => r.StatusCode == HttpStatusCode.Created).ShouldHaveStatus<int>(HttpStatusCode.Created);
        Assert.Contains(pair, r => r.StatusCode == HttpStatusCode.Conflict);
        Assert.Equal("attempts", (await GetQuizAsync(student, quiz.Id)).AccessBlock);
        var result = await student.GetAsync<ResultResponse>($"/api/results/{id}");
        Assert.True(result.ScoreOnly);
        Assert.True(result.Score > 0);
        Assert.False(result.AnswersRevealed);
        Assert.Empty(result.Quiz.Questions);
        Assert.Empty(result.ResultAnswers);
    }

    [Fact]
    public async Task StudioExam_SavesOutlineAndBlocksEarlyReadsAndSubmissions()
    {
        var owner = await api.CreateUserAsync();
        var author = api.Client(owner);
        var student = api.Client(await api.CreateUserAsync());
        var quiz = await api.CreateQuizAsync(owner);
        var update = AsUpdateRequest(quiz, "Scheduled exam");
        update.Questions[0].SectionName = "Generics";
        update.Questions[0].OutlineTitle = "Generic map";
        var start = DateTimeOffset.UtcNow.AddYears(5);
        update.ExamSettings = new(OpensAt: start, ClosesAt: start.AddHours(-1));
        await (await author.PutAsJsonAsync($"/api/quizzes/{quiz.Id}", update)).ShouldHaveStatus(HttpStatusCode.BadRequest);
        update.ExamSettings = new(OpensAt: start, ClosesAt: start.AddHours(1), AnswerRelease: "afterClose", ShowScore: false);
        await (await author.PutAsJsonAsync($"/api/quizzes/{quiz.Id}", update)).ShouldHaveStatus(HttpStatusCode.OK);
        var draft = await author.GetAsync<QuizResponse>($"/api/quizzes/{quiz.Id}/draft");
        Assert.Equal("Generics", draft.Questions.First().SectionName);
        Assert.Equal("Generic map", draft.Questions.First().OutlineTitle);
        var take = await GetQuizAsync(student, quiz.Id);
        Assert.Equal("schedule", take.AccessBlock);
        Assert.Empty(take.Questions);
        var submission = await CorrectResultRequestAsync(draft);
        await (await student.PostAsJsonAsync("/api/results", submission)).ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task StudioExam_CodeInputExposesOnlyModeAndUsesTextGrading()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner, questionCount: 1);
        var update = AsUpdateRequest(quiz, "Code input");
        var question = update.Questions.Single();
        question.QuestionType = "FillInTheBlank";
        question.GradingConfig = """{"codeInput":true,"caseSensitive":true}""";
        question.Answers = [new UpdateAnswerRequest { Text = "return x;", IsCorrect = true }];
        await (await api.Client(owner).PutAsJsonAsync($"/api/quizzes/{quiz.Id}", update)).ShouldHaveStatus(HttpStatusCode.OK);
        var student = api.Client(await api.CreateUserAsync());
        var take = await GetQuizAsync(student, quiz.Id);
        Assert.True(take.Questions.Single().CodeInput);
        Assert.Empty(take.Questions.Single().Answers);
        var submission = new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 10,
            ResultAnswers = [new SubmitResultAnswerRequest { QuestionId = take.Questions.Single().Id, TextAnswer = "return x;" }],
        };
        var id = await (await student.PostAsJsonAsync("/api/results", submission)).ShouldHaveStatus<int>(HttpStatusCode.Created);
        Assert.True((await student.GetAsync<ResultResponse>($"/api/results/{id}")).Score > 0);
    }

    #region Happy cases

    [Fact]
    public async Task Create_ValidRequest_IsReadableByIdListAndMyQuizzes()
    {
        var owner = await api.CreateUserAsync();
        var title = $"Findable {Guid.NewGuid():N}"[..24];

        var quiz = await api.CreateQuizAsync(owner, questionCount: 3, title: title);

        var id = quiz.Id;
        Assert.Equal(3, quiz.QuestionCount);
        Assert.Equal(owner.Id, quiz.Owner.Id);

        var anonymous = api.Client();
        var readable = await GetQuizAsync(anonymous, id);
        Assert.Equal(title, readable.Title);
        Assert.Equal(id, readable.Id);
        Assert.Contains(id, await ListIdsAsync(anonymous, $"/api/quizzes?search={Uri.EscapeDataString(title)}"));
        Assert.Contains(id, await ListIdsAsync(api.Client(owner), "/api/quizzes/mine"));
    }

    [Fact]
    public async Task Create_QuotedSubjectIdAndPascalCaseInput_ReturnsNumericId()
    {
        var owner = await api.CreateUserAsync();
        var request = JsonNode.Parse(System.Text.Json.JsonSerializer.Serialize(TestApi.QuizRequest()))!.AsObject();
        request.Remove("subjectId");
        request["SubjectId"] = TestApi.SeededSubjectId.ToString(System.Globalization.CultureInfo.InvariantCulture);

        var client = api.Client(owner);
        var response = await client.PostAsJsonAsync("/api/quizzes", request);

        var quizId = (await response.ShouldHaveStatus(HttpStatusCode.Created)).GetValue<int>();
        Assert.True(quizId > 0);
        Assert.Equal($"/api/quizzes/{quizId}", response.Headers.Location?.AbsolutePath);
        var quiz = await client.GetAsync<QuizResponse>($"/api/quizzes/{quizId}/draft");
        Assert.Equal(owner.Id, quiz.Owner.Id);
        Assert.Equal(TestApi.SeededSubjectName, quiz.SubjectName);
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

        var first = await anonymous.GetAsync<PagingResult<QuizSummaryResponse>>(url);
        Assert.Equal(3, first.TotalCount);
        Assert.Equal(1, first.Page);
        Assert.Equal(2, first.PageSize);
        Assert.Equal(new[] { large.Id, medium.Id }, first.Items.Select(summary => summary.Id));

        var second = await anonymous.GetAsync<PagingResult<QuizSummaryResponse>>($"{url}&page=2");
        Assert.Equal(3, second.TotalCount);
        Assert.Equal(small.Id, Assert.Single(second.Items).Id);

        var pastEnd = await anonymous.GetAsync<PagingResult<QuizSummaryResponse>>($"{url}&page={int.MaxValue}");
        Assert.Equal(3, pastEnd.TotalCount);
        Assert.Empty(pastEnd.Items);

        var oldest = await anonymous.GetAsync<PagingResult<QuizSummaryResponse>>(
            $"/api/quizzes/by-subject-slug/{TestApi.SeededSubjectSlug}?search={search}&pageSize=1&sortBy=createdAt");
        Assert.Equal(3, oldest.TotalCount);
        Assert.Equal(medium.Id, Assert.Single(oldest.Items).Id);

        var mine = await api.Client(owner).GetAsync<PagingResult<QuizSummaryResponse>>($"/api/quizzes/mine?search={search}&pageSize=1");
        Assert.Equal(4, mine.TotalCount);
        Assert.Single(mine.Items);

        var managementUrl = $"/api/quizzes/management?search={search}";
        await api.Client(owner).GetJsonAsync(managementUrl, HttpStatusCode.Forbidden);
        var managed = await api.Client(await api.CreateAdminAsync()).GetAsync<PagingResult<QuizSummaryResponse>>(managementUrl);
        Assert.Equal(4, managed.TotalCount);
    }

    [Fact]
    public async Task List_SearchIsCaseInsensitiveAndEscapesLikeWildcards()
    {
        var owner = await api.CreateUserAsync();
        var token = Guid.NewGuid().ToString("N")[..8];
        var quiz = await api.CreateQuizAsync(owner, title: $"Algebra_{token} 100%");
        var anonymous = api.Client();

        Assert.Contains(quiz.Id, await ListIdsAsync(anonymous, $"/api/quizzes?search={Uri.EscapeDataString($"algebra_{token.ToUpperInvariant()}")}"));
        Assert.Contains(quiz.Id, await ListIdsAsync(anonymous, $"/api/quizzes?search={Uri.EscapeDataString($"{token} 100%")}"));
        Assert.DoesNotContain(quiz.Id, await ListIdsAsync(anonymous, "/api/quizzes?search=___"));
    }

    [Fact]
    public async Task Update_Owner_ChangesQuizAndKeepsOwner()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);

        var response = await api.Client(owner).PutAsJsonAsync($"/api/quizzes/{quiz.Id}", AsUpdateRequest(quiz, "Edited title"));

        await response.ShouldHaveStatus(HttpStatusCode.OK);
        var reloaded = await GetQuizAsync(api.Client(), quiz.Id);
        Assert.Equal("Edited title", reloaded.Title);
        Assert.Equal(owner.Id, reloaded.Owner.Id);
    }

    [Fact]
    public async Task Update_Admin_ChangesQuizAndKeepsOriginalOwner()
    {
        var owner = await api.CreateUserAsync();
        var admin = await api.CreateAdminAsync();
        var quiz = await api.CreateQuizAsync(owner);

        var response = await api.Client(admin).PutAsJsonAsync($"/api/quizzes/{quiz.Id}", AsUpdateRequest(quiz, "Moderated"));

        await response.ShouldHaveStatus(HttpStatusCode.OK);
        var reloaded = await GetQuizAsync(api.Client(), quiz.Id);
        Assert.Equal("Moderated", reloaded.Title);
        Assert.Equal(owner.Id, reloaded.Owner.Id);
    }

    [Fact]
    public async Task Update_PublishedQuiz_ReturnsIdAndPublishesSavedContent()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);

        var title = $"Edited {Guid.NewGuid():N}";

        var client = api.Client(owner);
        var response = await client.PutAsJsonAsync($"/api/quizzes/{quiz.Id}", AsUpdateRequest(quiz, title));

        var quizId = (await response.ShouldHaveStatus(HttpStatusCode.OK)).GetValue<int>();
        Assert.Equal(quiz.Id, quizId);
        var body = await client.GetAsync<QuizResponse>($"/api/quizzes/{quizId}/draft");
        Assert.Equal(title, body.Title);
        Assert.Equal(owner.Id, body.Owner.Id);
        Assert.NotNull(body.PublishedId);
        Assert.NotEqual(quiz.PublishedId, body.PublishedId);
        Assert.Equal(quiz.Questions.Select(question => question.Text), body.Questions.Select(question => question.Text));
        // The draft keeps its question rows; only the new published copy gets cloned ones.
        Assert.Equal(quiz.Questions.Select(question => question.Id), body.Questions.Select(question => question.Id));
        var published = await api.GetPublishedQuestionsAsync(body);
        Assert.Empty(body.Questions.Select(question => question.Id).Intersect(published.Select(question => question.Id)));
    }

    [Fact]
    public async Task Update_ChangesQuizImages_KeepsImagesReferencedByTheEarlierPublication()
    {
        var owner = await api.CreateUserAsync();
        await using var host = api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("BackgroundJobs:Enabled", "true");
            builder.UseSetting("BackgroundJobs:WorkerCount", "1");
            builder.UseSetting("Database:MigrateOnStartup", "false");
        });
        using var client = host.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", owner.Token);

        var oldThumbnail = await UploadImageAsync("/api/quizzes/thumbnails");
        var oldQuestionImage = await UploadImageAsync("/api/quizzes/question-images");
        var retainedImage = await UploadImageAsync("/api/quizzes/question-images");
        var create = JsonSerializer.SerializeToNode(TestApi.QuizRequest())!.AsObject();
        create["thumbnailUrl"] = oldThumbnail;
        create["questions"]![0]!["imageUrl"] = oldQuestionImage;
        create["questions"]![1]!["imageUrl"] = retainedImage;
        var quizId = await (await client.PostAsJsonAsync("/api/quizzes", create))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);
        var quiz = await client.GetAsync<QuizResponse>($"/api/quizzes/{quizId}/draft");

        var update = AsUpdateRequest(quiz, quiz.Title);
        update.ThumbnailUrl = retainedImage;
        update.Questions = update.Questions.Where(question => question.ImageUrl != oldQuestionImage).ToList();
        Assert.Single(update.Questions);
        var updatedId = await (await client.PutAsJsonAsync($"/api/quizzes/{quiz.Id}", update))
            .ShouldHaveStatus<int>(HttpStatusCode.OK);
        var saved = await client.GetAsync<QuizResponse>($"/api/quizzes/{updatedId}/draft");
        Assert.Equal(retainedImage, saved.Thumbnail);
        Assert.Equal(retainedImage, Assert.Single(saved.Questions).ImageUrl);

        var storage = host.Services.GetRequiredService<JobStorage>();
        await WaitForImageCleanupAsync(storage, oldThumbnail);
        await WaitForImageCleanupAsync(storage, oldQuestionImage);
        await (await client.DeleteAsync($"/api/quizzes/thumbnails/{Path.GetFileNameWithoutExtension(oldThumbnail)}"))
            .ShouldHaveStatus(HttpStatusCode.Conflict);
        await (await client.DeleteAsync($"/api/quizzes/question-images/{Path.GetFileNameWithoutExtension(oldQuestionImage)}"))
            .ShouldHaveStatus(HttpStatusCode.Conflict);
        Assert.True(api.Images.Exists(oldThumbnail));
        Assert.True(api.Images.Exists(oldQuestionImage));
        Assert.True(api.Images.Exists(retainedImage));

        async Task<string> UploadImageAsync(string url)
        {
            using var file = TestApi.PngUpload();
            var image = await (await client.PostAsync(url, file)).ShouldHaveStatus<ThumbnailResponse>(HttpStatusCode.OK);
            return image.ThumbnailUrl;
        }
    }

    [Fact]
    public async Task Create_ConcurrentSameTitle_PersistsBothWithDistinctIds()
    {
        var user = await api.CreateUserAsync();
        var client = api.Client(user);
        var title = $"Concurrent quiz {Guid.NewGuid():N}";
        var request = TestApi.QuizRequest(title);

        var responses = await Task.WhenAll(
            client.PostAsJsonAsync("/api/quizzes", request),
            client.PostAsJsonAsync("/api/quizzes", request));

        var firstId = await responses[0].ShouldHaveStatus<int>(HttpStatusCode.Created);
        var secondId = await responses[1].ShouldHaveStatus<int>(HttpStatusCode.Created);
        Assert.NotEqual(firstId, secondId);
        Assert.Equal(title, (await GetQuizAsync(client, firstId)).Title);
        Assert.Equal(title, (await GetQuizAsync(client, secondId)).Title);
    }

    [Fact]
    public async Task Update_ReplacesQuestionsAndAnswers()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner, questionCount: 3);
        var request = AsUpdateRequest(quiz, "Reworked");
        var kept = request.Questions[0];
        kept.Text = "Changed text?";
        kept.Answers.Add(new UpdateAnswerRequest { Text = "Added", IsCorrect = false, Explanation = "" });
        request.Questions.RemoveRange(1, 2);
        request.Questions.Add(new UpdateQuestionRequest
        {
            Text = "Brand new?", QuestionType = "SingleChoice", Points = 2, Explanation = "",
            Answers =
            [
                new UpdateAnswerRequest { Text = "Yes", IsCorrect = true, Explanation = "" },
                new UpdateAnswerRequest { Text = "No", IsCorrect = false, Explanation = "" },
            ],
        });

        await (await api.Client(owner).PutAsJsonAsync($"/api/quizzes/{quiz.Id}", request)).ShouldHaveStatus(HttpStatusCode.OK);

        var reloaded = await GetQuizAsync(api.Client(), quiz.Id);
        var byText = reloaded.Questions.ToDictionary(question => question.Text);
        Assert.Equal(2, byText.Count);
        Assert.NotEqual(kept.Id, byText["Changed text?"].Id);
        Assert.Equal(3, byText["Changed text?"].Answers.Count);
        Assert.Equal(2, byText["Brand new?"].Answers.Count);
        Assert.Equal(2, reloaded.QuestionCount);
    }

    [Fact]
    public async Task Delete_QuizWithResultsSavesAndLiveSessionAnswers_RemovesEverything()
    {
        var owner = await api.CreateUserAsync("host");
        var user = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner, questionCount: 1);
        var quizId = quiz.Id;
        var publishedQuestion = (await api.GetPublishedQuestionsAsync(quiz))[0];
        var correctId = publishedQuestion.Answers.First(answer => answer.IsCorrect).Id;

        await (await api.Client(user).PostAsJsonAsync("/api/results", await CorrectResultRequestAsync(quiz))).ShouldHaveStatus(HttpStatusCode.Created);
        await (await api.Client(user).PostAsync($"/api/saved-quizzes/{quizId}/toggle", null)).ShouldHaveStatus(HttpStatusCode.OK);

        var sessionId = await (await api.Client(owner).PostAsJsonAsync("/api/quiz-sessions", new { quizId }))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);
        await using (var host = await HubClient.ConnectAsync(api, owner))
        await using (var participant = await HubClient.ConnectAsync(api, user))
        {
            var live = $"/api/quiz-sessions/{sessionId}";
            await (await participant.PostAsync($"{live}/join")).ShouldHaveStatus(HttpStatusCode.OK);
            await (await host.PostAsync($"{live}/start")).ShouldHaveStatus(HttpStatusCode.NoContent);
            await (await host.PostAsync($"{live}/advance-question")).ShouldHaveStatus(HttpStatusCode.NoContent);
            var questionId = (await participant.NextAsync(WebSocketEnum.MessageContentType.QuizSessionQuestionStarted)).GetProperty("questionId").GetInt32();
            await (await participant.PostAsync($"{live}/answers", new { questionId, answerId = correctId, timeTaken = 2 }))
                .ShouldHaveStatus(HttpStatusCode.OK);
        }

        using var scope = api.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var questionIdToRemove = publishedQuestion.Id;
        var violation = await Assert.ThrowsAsync<PostgresException>(() => context.Questions
            .Where(question => question.Id == questionIdToRemove)
            .ExecuteDeleteAsync());
        Assert.Equal(PostgresErrorCodes.ForeignKeyViolation, violation.SqlState);

        await (await api.Client(owner).DeleteAsync($"/api/quizzes/{quizId}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        await api.Client().GetJsonAsync($"/api/quizzes/{quizId}", HttpStatusCode.NotFound);
        Assert.Empty(await ListIdsAsync(api.Client(user), "/api/saved-quizzes"));

        // The database cascade removed every row that referenced the quiz
        Assert.False(await context.Results.AnyAsync(result => result.QuizId == quizId));
        Assert.False(await context.SavedQuizzes.AnyAsync(save => save.QuizId == quizId));
        Assert.False(await context.QuizSessions.AnyAsync(s => s.QuizId == quizId));
        Assert.False(await context.QuizSessionParticipants.AnyAsync(p => p.QuizSessionId == sessionId));
        Assert.False(await context.QuizSessionAnswers.AnyAsync(a => a.QuizSessionId == sessionId));
        Assert.False(await context.Questions.AnyAsync(question => question.QuizId == quizId));
        Assert.False(await context.Quizzes.AnyAsync(copy => copy.OriginalQuizId == quizId));
        Assert.False(await context.Questions.AnyAsync(question => question.QuizId == quiz.PublishedId));
    }

    [Fact]
    public async Task Delete_Owner_RemovesQuiz()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);

        await (await api.Client(owner).DeleteAsync($"/api/quizzes/{quiz.Id}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        await api.Client().GetJsonAsync($"/api/quizzes/{quiz.Id}", HttpStatusCode.NotFound);
    }

    [Theory]
    [InlineData(int.MaxValue, null, null)]
    [InlineData(null, int.MaxValue, null)]
    [InlineData(null, null, int.MaxValue)]
    public async Task AiGenerate_InvalidContext_ReturnsBadRequest(int? curriculumId, int? gradeId, int? topicId)
    {
        var user = await api.CreateUserAsync();
        var response = await api.Client(user).PostAsJsonAsync("/api/quizzes/generate-draft", new GenerateQuizRequest
        {
            Title = "Solar system",
            SubjectId = TestApi.SeededSubjectId,
            CurriculumId = curriculumId,
            GradeId = gradeId,
            TopicId = topicId,
        });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task AiGenerate_ValidRequest_ReturnsGeneratedQuestions()
    {
        var user = await api.CreateUserAsync();

        var response = await api.Client(user).PostAsJsonAsync("/api/quizzes/generate-draft", new GenerateQuizRequest
        {
            Title = "Solar system",
            Difficulty = "Beginner",
            SubjectId = TestApi.SeededSubjectId,
            NumQuestions = 4,
            IncludeExplanations = true,
        });

        // A legacy request omits grade and curriculum. Only existing curriculum entities have IDs.
        var body = await response.ShouldHaveStatus(HttpStatusCode.OK);
        Assert.Equal("Solar system", body.Str("title"));
        Assert.Equal(TestApi.SeededGradeId, body.Int("gradeId"));
        Assert.Equal(TestApi.SeededCurriculumId, body.Int("curriculumId"));
        Assert.Equal(4, body["questions"]!.AsArray().Count);
        Assert.Equal(TestApi.SeededSubjectId, body.Int("subjectId"));
        Assert.False(body.AsObject().ContainsKey("id"));
        Assert.All(body["questions"]!.AsArray(), question =>
        {
            Assert.False(question!.AsObject().ContainsKey("id"));
            Assert.All(question["answers"]!.AsArray(),
                answer => Assert.False(answer!.AsObject().ContainsKey("id")));
        });
    }

    [Theory]
    [InlineData("thumbnails")]
    [InlineData("question-images")]
    public async Task QuizImage_UploadThenOwnerDestroys_ReturnsNoContentAndRemovesImage(string imageType)
    {
        var owner = await api.CreateUserAsync();
        var client = api.Client(owner);
        using var file = TestApi.PngUpload();
        var upload = await (await client.PostAsync($"/api/quizzes/{imageType}", file))
            .ShouldHaveStatus<ThumbnailResponse>(HttpStatusCode.OK);
        var url = upload.ThumbnailUrl;
        var publicId = Path.GetFileNameWithoutExtension(url);

        var response = await client.DeleteAsync($"/api/quizzes/{imageType}/{publicId}");

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        Assert.Empty(await response.Content.ReadAsStringAsync());
        Assert.False(api.Images.Exists(url));
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Delete_WithThumbnail_JobDeletesOnlyUnreferencedImage(bool thumbnailInUse)
    {
        var owner = await api.CreateUserAsync();
        await using var host = api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("BackgroundJobs:Enabled", "true");
            builder.UseSetting("BackgroundJobs:WorkerCount", "1");
            builder.UseSetting("Database:MigrateOnStartup", "false");
        });
        using var client = host.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", owner.Token);

        using var file = TestApi.PngUpload();
        var image = await (await client.PostAsync("/api/quizzes/thumbnails", file))
            .ShouldHaveStatus<ThumbnailResponse>(HttpStatusCode.OK);
        var request = JsonSerializer.SerializeToNode(TestApi.QuizRequest())!.AsObject();
        request["thumbnailUrl"] = image.ThumbnailUrl;
        var quizId = await (await client.PostAsJsonAsync("/api/quizzes", request))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);
        if (thumbnailInUse)
        {
            request["title"] = "Quiz sharing the thumbnail";
            await (await client.PostAsJsonAsync("/api/quizzes", request)).ShouldHaveStatus(HttpStatusCode.Created);
        }

        await (await client.DeleteAsync($"/api/quizzes/{quizId}")).ShouldHaveStatus(HttpStatusCode.NoContent);
        await client.GetJsonAsync($"/api/quizzes/{quizId}", HttpStatusCode.NotFound);

        await WaitForImageCleanupAsync(host.Services.GetRequiredService<JobStorage>(), image.ThumbnailUrl);
        Assert.Equal(thumbnailInUse, api.Images.Exists(image.ThumbnailUrl));
    }

    private static async Task WaitForImageCleanupAsync(JobStorage storage, string imageUrl)
    {
        var publicId = Path.GetFileNameWithoutExtension(imageUrl);
        var monitoring = storage.GetMonitoringApi();
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(45));
        while (!monitoring.SucceededJobs(0, 20).Any(entry =>
            entry.Value.Job is { } job && job.Type == typeof(OnDeleteQuizThumbnailJob) &&
            Equals(job.Args[0], publicId)))
        {
            await Task.Delay(TimeSpan.FromMilliseconds(100), timeout.Token);
        }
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

        var response = await api.Client(other).PutAsJsonAsync($"/api/quizzes/{quiz.Id}", AsUpdateRequest(quiz, "Hijacked"));

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.Equal(quiz.Title, (await GetQuizAsync(api.Client(), quiz.Id)).Title);
    }

    [Fact]
    public async Task Delete_OtherUser_IsRejectedAndKeepsQuiz()
    {
        var owner = await api.CreateUserAsync();
        var other = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);

        var response = await api.Client(other).DeleteAsync($"/api/quizzes/{quiz.Id}");

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        await GetQuizAsync(api.Client(), quiz.Id);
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
        var upload = await (await ownerClient.PostAsync("/api/quizzes/thumbnails", TestApi.PngUpload()))
            .ShouldHaveStatus<ThumbnailResponse>(HttpStatusCode.OK);
        var url = upload.ThumbnailUrl;
        var request = JsonNode.Parse(System.Text.Json.JsonSerializer.Serialize(TestApi.QuizRequest()))!.AsObject();
        request["thumbnailUrl"] = url;
        await (await ownerClient.PostAsJsonAsync("/api/quizzes", request)).ShouldHaveStatus(HttpStatusCode.Created);

        var response = await api.Client(other).DeleteAsync($"/api/quizzes/thumbnails/{Path.GetFileNameWithoutExtension(url)}");

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.True(api.Images.Exists(url));
    }

    [Fact]
    public async Task AiGenerate_OverTheLimit_ReturnsTooManyRequests()
    {
        var user = await api.CreateUserAsync();
        var request = new GenerateQuizRequest
        {
            Title = "Solar system",
            Difficulty = "Beginner",
            SubjectId = TestApi.SeededSubjectId,
            NumQuestions = 1,
        };

        // The default limit: 20 drafts per user an hour
        for (var draft = 0; draft < 20; draft++)
        {
            var allowed = await api.Client(user).PostAsJsonAsync("/api/quizzes/generate-draft", request);
            await allowed.ShouldHaveStatus(HttpStatusCode.OK);
        }

        var limited = await api.Client(user).PostAsJsonAsync("/api/quizzes/generate-draft", request);

        await limited.ShouldHaveStatus(HttpStatusCode.TooManyRequests);
        Assert.True(limited.Headers.RetryAfter?.Delta > TimeSpan.Zero);
    }

    #endregion

    #region Validation cases

    [Theory]
    [InlineData("thumbnails", false)]
    [InlineData("thumbnails", true)]
    [InlineData("question-images", false)]
    [InlineData("question-images", true)]
    public async Task UploadImage_InvalidImageSignatureOrExtension_ReturnsBadRequest(string action, bool mismatchedExtension)
    {
        var client = api.Client(await api.CreateUserAsync());
        using var file = mismatchedExtension ? TestApi.PngUpload("image.jpg") : new MultipartFormDataContent();
        if (!mismatchedExtension)
        {
            var content = new StringContent("This is text rather than an image.");
            content.Headers.ContentType = new MediaTypeHeaderValue("image/png");
            file.Add(content, "file", "image.png");
        }

        var response = await client.PostAsync($"/api/quizzes/{action}", file);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    private static JsonObject QuizRequestJson() =>
        JsonSerializer.SerializeToNode(TestApi.QuizRequest(questionCount: 1))!.AsObject();

    private static JsonObject FirstQuestion(JsonObject request) => request["questions"]![0]!.AsObject();

    public static TheoryData<string> InvalidRequests => new()
    {
        "blank title", "title too long", "passing score below 0", "passing score above 100",
        "blank question text", "zero points", "one answer", "blank answer text", "duplicate answer", "no correct answer",
    };

    private static void Break(JsonObject request, string rule)
    {
        var question = FirstQuestion(request);
        switch (rule)
        {
            case "blank title": request["title"] = "   "; break;
            case "title too long": request["title"] = new string('a', 201); break;
            case "passing score below 0": request["passingScore"] = -1; break;
            case "passing score above 100": request["passingScore"] = 101; break;
            case "blank question text": question["text"] = " "; break;
            case "zero points": question["points"] = 0; break;
            case "one answer": question["answers"]!.AsArray().RemoveAt(1); break;
            case "blank answer text": question["answers"]![1]!["text"] = " "; break;
            case "duplicate answer":
                question["answers"]![0]!["text"] = "Hà Nội";
                question["answers"]![1]!["text"] = " HÀ NỘI ";
                break;
            case "no correct answer": question["answers"]![0]!["isCorrect"] = false; break;
            default: throw new ArgumentOutOfRangeException(nameof(rule), rule, null);
        }
    }

    [Theory]
    [MemberData(nameof(InvalidRequests))]
    public async Task Create_BreaksQuizRule_ReturnsBadRequestAndCreatesNothing(string rule)
    {
        var owner = await api.CreateUserAsync();
        var client = api.Client(owner);
        var request = QuizRequestJson();
        Break(request, rule);

        var response = await client.PostAsJsonAsync("/api/quizzes", request);

        // Request annotations answer with a validation problem; the rules only the entity checks with a problem detail
        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.Empty(await ListIdsAsync(client, "/api/quizzes/mine"));
    }

    [Theory]
    [MemberData(nameof(InvalidRequests))]
    public async Task Update_BreaksQuizRule_ReturnsBadRequestAndKeepsQuiz(string rule)
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner, questionCount: 1);
        var request = JsonSerializer.SerializeToNode(AsUpdateRequest(quiz, quiz.Title),
            new JsonSerializerOptions(JsonSerializerDefaults.Web))!.AsObject();
        Break(request, rule);

        var response = await api.Client(owner).PutAsJsonAsync($"/api/quizzes/{quiz.Id}", request);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        var stored = await GetQuizAsync(api.Client(owner), quiz.Id);
        Assert.Equal(quiz.Title, stored.Title);
        Assert.Equal(quiz.PassingScore, stored.PassingScore);
    }

    [Fact]
    public async Task Create_BoundaryValues_AreAccepted()
    {
        var request = QuizRequestJson();
        request["title"] = new string('a', 200);
        request["passingScore"] = 100;

        var client = api.Client(await api.CreateUserAsync());
        var response = await client.PostAsJsonAsync("/api/quizzes", request);

        var quizId = await response.ShouldHaveStatus<int>(HttpStatusCode.Created);
        var quiz = await client.GetAsync<QuizResponse>($"/api/quizzes/{quizId}/draft");
        Assert.Equal(100, quiz.PassingScore);
    }

    #endregion

    [Fact]
    public async Task GetById_TakeQuizOmitsSolutionsAndSlug()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);
        Assert.Contains(quiz.Questions[0].Answers, answer => answer.IsCorrect);

        // Read as JSON: the test checks that the solutions are absent from the payload, not only from the type
        var body = await api.Client().GetJsonAsync($"/api/quizzes/{quiz.Id}");
        Assert.False(body.AsObject().ContainsKey("slug"));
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

    [Fact]
    public async Task GetBySlug_RetiredEndpoint_ReturnsGone()
    {
        var problem = await api.Client().GetJsonAsync("/api/quizzes/by-slug/old-quiz", HttpStatusCode.Gone);
        Assert.Contains("/api/quizzes/{id}", problem["detail"]!.GetValue<string>());
    }

    [Fact]
    public async Task Read_PrivateQuizIsAvailableToOwnerAndAdminOnly()
    {
        var owner = await api.CreateUserAsync();
        var admin = await api.CreateAdminAsync();
        var other = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner, isPublic: false);
        var id = quiz.Id;

        var quizUrl = $"/api/quizzes/{id}";
        await api.Client().GetJsonAsync(quizUrl, HttpStatusCode.NotFound);
        await api.Client(other).GetJsonAsync(quizUrl, HttpStatusCode.NotFound);
        Assert.Equal(id, (await GetQuizAsync(api.Client(owner), id)).Id);
        Assert.Equal(id, (await GetQuizAsync(api.Client(admin), id)).Id);

        var search = Uri.EscapeDataString(quiz.Title);
        foreach (var url in new[] { $"/api/quizzes?search={search}", $"/api/quizzes?search={search}&isPublic=false", $"/api/quizzes/by-subject-slug/{TestApi.SeededSubjectSlug}" })
        {
            Assert.DoesNotContain(id, await ListIdsAsync(api.Client(other), url));
        }

        Assert.Contains(id, await ListIdsAsync(api.Client(owner), "/api/quizzes/mine?isPublic=false"));
    }

    [Fact]
    public async Task ChangeVisibility_PrivateQuizKeepsResultHistoryAndHidesSavedQuiz()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);
        var quizId = quiz.Id;
        var userClient = api.Client(await api.CreateUserAsync());
        var resultRequest = await CorrectResultRequestAsync(quiz);
        var resultId = await (await userClient.PostAsJsonAsync("/api/results", resultRequest)).ShouldHaveStatus<int>(HttpStatusCode.Created);
        await (await userClient.PostAsync($"/api/saved-quizzes/{quizId}/toggle", null)).ShouldHaveStatus<SavedQuizStatusResponse>(HttpStatusCode.OK);

        var update = AsUpdateRequest(quiz, quiz.Title);
        update.IsPublic = false;
        await (await api.Client(owner).PutAsJsonAsync($"/api/quizzes/{quizId}", update)).ShouldHaveStatus(HttpStatusCode.OK);

        await (await userClient.PostAsJsonAsync("/api/results", resultRequest)).ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await userClient.PostAsync($"/api/saved-quizzes/{quizId}/toggle", null)).ShouldHaveStatus(HttpStatusCode.NotFound);
        await userClient.GetJsonAsync($"/api/saved-quizzes/{quizId}/status", HttpStatusCode.NotFound);
        var savedPage = await userClient.GetAsync<PagingResult<QuizSummaryResponse>>("/api/saved-quizzes");
        Assert.Equal(0, savedPage.TotalCount);
        Assert.Empty(savedPage.Items);

        var review = await userClient.GetAsync<ResultResponse>($"/api/results/{resultId}");
        Assert.Equal(quizId, review.Quiz.Id);
        Assert.Contains(review.Quiz.Questions[0].Answers, answer => answer.IsCorrect);
    }

    #region Revised lifecycle and authoring

    [Fact]
    public async Task SaveDraft_WithZeroQuestions_SucceedsAndStaysHiddenFromPublic()
    {
        var owner = await api.CreateUserAsync();
        var other = await api.CreateUserAsync();
        var client = api.Client(owner);
        var response = await client.PostAsJsonAsync("/api/quizzes/drafts", new SaveQuizDraftRequest
        {
            Title = $"Draft {Guid.NewGuid():N}"[..20],
            SubjectId = TestApi.SeededSubjectId,
            IsPublic = true,
            Difficulty = "Beginner",
            PassingScore = 50,
            Tags = ["draft-tag"],
            Questions = [],
        });
        var body = await response.ShouldHaveStatus(HttpStatusCode.OK);
        Assert.Equal(6, Assert.IsType<JsonObject>(body).Count);
        var draft = (await response.Content.ReadFromJsonAsync<SaveQuizDraftResponse>())!;

        Assert.Equal("Draft", draft.Status);
        Assert.Null(draft.PublishedId);
        Assert.False(draft.HasUnpublishedChanges);
        Assert.NotEqual(0u, draft.DraftVersion);
        Assert.Empty(draft.Questions);
        var editable = await client.GetAsync<QuizResponse>($"/api/quizzes/{draft.Id}/draft");
        Assert.Null(editable.PublishedAt);
        Assert.Equal(TestApi.SeededSubjectId, editable.SubjectId);

        // Even with IsPublic = true, a Draft is invisible to anonymous/other users.
        await api.Client().GetJsonAsync($"/api/quizzes/{draft.Id}", HttpStatusCode.NotFound);
        await api.Client(other).GetJsonAsync($"/api/quizzes/{draft.Id}", HttpStatusCode.NotFound);
        Assert.DoesNotContain(draft.Id, await ListIdsAsync(api.Client(), "/api/quizzes"));
        Assert.Contains(draft.Id, await ListIdsAsync(api.Client(owner), "/api/quizzes/mine?status=Draft"));
    }

    [Fact]
    public async Task Publish_EmptyDraft_ReturnsBadRequest_AndValidDraftPublishes()
    {
        var owner = await api.CreateUserAsync();
        var client = api.Client(owner);
        var title = $"Publishable {Guid.NewGuid():N}"[..22];
        var draft = await (await client.PostAsJsonAsync("/api/quizzes/drafts", new SaveQuizDraftRequest
        {
            Title = title,
            SubjectId = TestApi.SeededSubjectId,
            IsPublic = true,
            Difficulty = "Beginner",
            PassingScore = 50,
            Questions = [],
        })).ShouldHaveStatus<SaveQuizDraftResponse>(HttpStatusCode.OK);

        await (await client.PostAsync($"/api/quizzes/{draft.Id}/publish", null))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);

        var input = new SaveQuizDraftRequest
        {
            Title = title,
            SubjectId = TestApi.SeededSubjectId,
            IsPublic = true,
            Difficulty = "Beginner",
            PassingScore = 50,
            Questions =
            [
                new SaveQuizDraftRequest.DraftQuestionRequest
                {
                    Text = "Ready?",
                    QuestionType = "SingleChoice",
                    Points = 10,
                    TimeLimitSeconds = 30,
                    Answers =
                    [
                        new SaveQuizDraftRequest.DraftAnswerRequest { Text = "Yes", IsCorrect = true },
                        new SaveQuizDraftRequest.DraftAnswerRequest { Text = "No", IsCorrect = false },
                    ],
                },
            ],
        };
        var saved = await (await client.PutAsJsonAsync($"/api/quizzes/{draft.Id}/draft", input))
            .ShouldHaveStatus<SaveQuizDraftResponse>(HttpStatusCode.OK);
        var check = await client.GetAsync<QuizPublishValidationResponse>($"/api/quizzes/{draft.Id}/publish-validation");
        Assert.True(check.IsValid);
        Assert.Equal(saved.DraftVersion, check.DraftVersion);
        Assert.Equal(1, check.QuestionCount);

        var response = await client.PostAsync($"/api/quizzes/{draft.Id}/publish?expectedDraftVersion={saved.DraftVersion}", null);
        var body = await response.ShouldHaveStatus(HttpStatusCode.OK);
        Assert.False(Assert.IsType<JsonObject>(body).ContainsKey("quiz"));
        var outcome = (await response.Content.ReadFromJsonAsync<QuizPublishResponse>())!;
        Assert.Equal("Succeeded", outcome.Status);
        Assert.Equal(draft.Id, outcome.QuizId);
        Assert.True(outcome.TrackingId > 0);
        var published = await client.GetAsync<QuizResponse>($"/api/quizzes/{outcome.QuizId}/draft");
        Assert.Equal(published.PublishedId, outcome.PublishedId);
        Assert.Equal("Published", published.Status);
        Assert.NotNull(published.PublishedAt);
        var question = Assert.Single(published.Questions);
        var savedQuestion = Assert.Single(saved.Questions);
        Assert.Equal(question.Id, savedQuestion.Id);
        Assert.Equal(question.Answers.Select(answer => answer.Id), savedQuestion.AnswerIds);
        Assert.Equal(30, question.TimeLimitSeconds);
        await api.Client().GetAsync<TakeQuizResponse>($"/api/quizzes/{draft.Id}");

        input.Title = title + " revised";
        await (await client.PutAsJsonAsync($"/api/quizzes/{draft.Id}/draft", input))
            .ShouldHaveStatus(HttpStatusCode.OK);
        var changes = await client.GetAsync<QuizPublishValidationResponse>($"/api/quizzes/{draft.Id}/publish-validation");
        Assert.True(changes.DetailsChanged);
        Assert.False(changes.QuestionsChanged);

        input.Title = title;
        var restored = await (await client.PutAsJsonAsync($"/api/quizzes/{draft.Id}/draft", input))
            .ShouldHaveStatus<SaveQuizDraftResponse>(HttpStatusCode.OK);
        Assert.False(restored.HasUnpublishedChanges);

        input.Title = title + " to discard";
        input.ExpectedDraftVersion = restored.DraftVersion;
        var edited = await (await client.PutAsJsonAsync($"/api/quizzes/{draft.Id}/draft", input))
            .ShouldHaveStatus<SaveQuizDraftResponse>(HttpStatusCode.OK);
        await (await client.PutAsJsonAsync($"/api/quizzes/{draft.Id}/draft", input))
            .ShouldHaveStatus(HttpStatusCode.Conflict);
        await (await client.PostAsync($"/api/quizzes/{draft.Id}/archive?expectedDraftVersion={restored.DraftVersion}", null))
            .ShouldHaveStatus(HttpStatusCode.Conflict);
        var discard = $"/api/quizzes/{draft.Id}/draft/discard?expectedDraftVersion=";
        await (await client.PostAsync(discard + restored.DraftVersion, null)).ShouldHaveStatus(HttpStatusCode.Conflict);
        await (await client.PostAsync(discard + edited.DraftVersion, null)).ShouldHaveStatus(HttpStatusCode.OK);
        var reverted = await client.GetAsync<QuizResponse>($"/api/quizzes/{draft.Id}/draft");
        Assert.Equal(title, reverted.Title);
        Assert.Equal(published.PublishedId, reverted.PublishedId);
        Assert.False(reverted.HasUnpublishedChanges);
        Assert.NotEqual(edited.DraftVersion, reverted.DraftVersion);
        Assert.Equal(question.Text, Assert.Single(reverted.Questions).Text);
    }

    [Fact]
    public async Task Publish_LargeDraft_RunsInJob_AndReportsThroughTheStatusEndpoint()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);
        await using var host = api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("BackgroundJobs:Enabled", "true");
            builder.UseSetting("BackgroundJobs:WorkerCount", "1");
            builder.UseSetting("Database:MigrateOnStartup", "false");
        });
        using var client = host.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", owner.Token);
        var draftTitle = $"Job {Guid.NewGuid():N}";
        var request = AsUpdateRequest(quiz, draftTitle);
        request.Questions.Reverse();
        request.Questions[0].Answers.Reverse();
        // More questions than the inline limit, so the publish goes to the background job.
        var template = request.Questions[^1];
        while (request.Questions.Count <= QuizPublishDefaults.InlineQuestionLimit)
        {
            request.Questions.Add(new UpdateQuestionRequest
            {
                Text = $"Extra {request.Questions.Count}?",
                QuestionType = template.QuestionType,
                Points = template.Points,
                Answers = template.Answers.Select(answer => new UpdateAnswerRequest
                {
                    Text = answer.Text,
                    IsCorrect = answer.IsCorrect,
                }).ToList(),
            });
        }
        var draft = await (await client.PutAsJsonAsync($"/api/quizzes/{quiz.Id}/draft", request))
            .ShouldHaveStatus<SaveQuizDraftResponse>(HttpStatusCode.OK);
        Assert.Equal(quiz.Id, draft.Id);
        Assert.Equal(quiz.PublishedId, draft.PublishedId);
        Assert.True(draft.HasUnpublishedChanges);
        Assert.Equal(request.Questions.Count, draft.Questions.Count);
        Assert.Equal(request.Questions[0].Id, draft.Questions[0].Id);
        Assert.Equal(request.Questions[0].Answers.Select(answer => answer.Id)
            , draft.Questions[0].AnswerIds.Select(id => (int?)id));

        var publishUrl = $"/api/quizzes/{quiz.Id}/publish?expectedDraftVersion={draft.DraftVersion}";
        using var queued = await client.PostAsync(publishUrl, null);
        var acceptedBody = await queued.ShouldHaveStatus(HttpStatusCode.Accepted);
        Assert.False(Assert.IsType<JsonObject>(acceptedBody).ContainsKey("quiz"));
        var accepted = (await queued.Content.ReadFromJsonAsync<QuizPublishResponse>())!;
        Assert.Equal("InProgress", accepted.Status);
        var statusUrl = $"/api/quizzes/{quiz.Id}/publish-trackings/{accepted.TrackingId}";
        Assert.NotNull(queued.Headers.Location);
        Assert.EndsWith(statusUrl, queued.Headers.Location!.ToString(), StringComparison.Ordinal);
        // The same version conflicts whether the job is still running or has already published it.
        await (await client.PostAsync(publishUrl, null)).ShouldHaveStatus(HttpStatusCode.Conflict);

        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(45));
        QuizPublishResponse status;
        while (true)
        {
            status = await client.GetAsync<QuizPublishResponse>(statusUrl);
            Assert.NotEqual("Failed", status.Status);
            if (status.Status == "Succeeded")
            {
                break;
            }
            await Task.Delay(TimeSpan.FromMilliseconds(100), timeout.Token);
        }

        var published = await GetQuizAsync(client, quiz.Id);
        Assert.Equal(draftTitle, published.Title);
        Assert.Equal(status.PublishedId, published.PublishedId);
        Assert.NotEqual(quiz.PublishedId, published.PublishedId);
        await api.Client().GetJsonAsync($"/api/quizzes/{published.PublishedId}", HttpStatusCode.NotFound);

        var editable = await client.GetAsync<QuizResponse>($"/api/quizzes/{quiz.Id}/draft");
        Assert.Equal(request.Questions.Select(question => question.Text), editable.Questions.Select(question => question.Text));
        Assert.Equal(request.Questions.SelectMany(question => question.Answers).Select(answer => (answer.Text, answer.IsCorrect))
            , editable.Questions.SelectMany(question => question.Answers).Select(answer => (answer.Text, answer.IsCorrect)));
        Assert.Equal(editable.Questions.Select(question => question.Id), draft.Questions.Select(question => question.Id));
        Assert.Equal(editable.Questions.SelectMany(question => question.Answers).Select(answer => answer.Id)
            , draft.Questions.SelectMany(question => question.AnswerIds));
        // The draft keeps its rows; the published copy owns cloned questions.
        Assert.Equal(request.Questions.Select(question => question.Text), published.Questions.Select(question => question.Text));
        Assert.Empty(editable.Questions.Select(question => question.Id).Intersect(published.Questions.Select(question => question.Id)));

        using var scope = host.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var copy = await db.Quizzes.SingleAsync(row => row.Id == published.PublishedId);
        Assert.Equal(QuizStatus.PublishedCopy, copy.Status);
        Assert.Equal(draftTitle, copy.Title);
        Assert.NotNull(copy.PublishedOn);
    }

    [Fact]
    public async Task Republish_ActivatesNewVersionAndKeepsAnOpenSessionOnItsOriginalCopy()
    {
        var owner = await api.CreateUserAsync();
        var participantUser = await api.CreateUserAsync();
        var client = api.Client(owner);
        var quiz = await api.CreateQuizAsync(owner, questionCount: 1);
        var runtimeUrl = $"/api/quizzes/{quiz.Id}";
        var draftUrl = $"/api/quizzes/{quiz.Id}/draft";
        var publishUrl = $"/api/quizzes/{quiz.Id}/publish";
        var request = new SaveQuizDraftRequest
        {
            Title = $"Revised {Guid.NewGuid():N}"[..22],
            SubjectId = TestApi.SeededSubjectId,
            IsPublic = true,
            Questions = [],
        };
        var incomplete = await (await client.PutAsJsonAsync(draftUrl, request))
            .ShouldHaveStatus<SaveQuizDraftResponse>(HttpStatusCode.OK);
        Assert.Equal("Published", incomplete.Status);
        Assert.True(incomplete.HasUnpublishedChanges);
        var mine = await client.GetAsync<PagingResult<QuizSummaryResponse>>("/api/quizzes/mine");
        Assert.True(Assert.Single(mine.Items, item => item.Id == quiz.Id).HasUnpublishedChanges);
        Assert.NotEqual(0u, incomplete.DraftVersion);

        await (await client.PostAsync(publishUrl, null)).ShouldHaveStatus(HttpStatusCode.BadRequest);
        var editable = await client.GetAsync<QuizResponse>($"/api/quizzes/{quiz.Id}/draft");
        var playable = await api.Client().GetAsync<TakeQuizResponse>(runtimeUrl);
        Assert.Equal(request.Title, editable.Title);
        Assert.Empty(editable.Questions);
        Assert.Equal(quiz.Title, playable.Title);
        Assert.Equal(quiz.Questions[0].Text, Assert.Single(playable.Questions).Text);

        var sessionId = await (await client.PostAsJsonAsync("/api/quiz-sessions", new { quizId = quiz.Id }))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);
        request.Questions =
        [
            new SaveQuizDraftRequest.DraftQuestionRequest
            {
                Id = quiz.Questions[0].Id,
                Text = "Revised question?",
                Answers = quiz.Questions[0].Answers.Select(answer => new SaveQuizDraftRequest.DraftAnswerRequest
                {
                    Id = answer.Id,
                    Text = answer.Text,
                    IsCorrect = answer.IsCorrect,
                }).ToList(),
            },
        ];
        var complete = await (await client.PutAsJsonAsync(draftUrl, request))
            .ShouldHaveStatus<SaveQuizDraftResponse>(HttpStatusCode.OK);
        Assert.NotEqual(incomplete.DraftVersion, complete.DraftVersion);

        await (await client.PostAsync($"{publishUrl}?expectedDraftVersion={incomplete.DraftVersion}", null))
            .ShouldHaveStatus(HttpStatusCode.Conflict);
        var outcome = await (await client.PostAsync($"{publishUrl}?expectedDraftVersion={complete.DraftVersion}", null))
            .ShouldHaveStatus<QuizPublishResponse>(HttpStatusCode.OK);
        var published = await client.GetAsync<QuizResponse>($"/api/quizzes/{outcome.QuizId}/draft");

        Assert.Equal(outcome.PublishedId, published.PublishedId);
        Assert.False(published.HasUnpublishedChanges);
        Assert.NotNull(published.PublishedAt);
        var revised = await api.Client().GetAsync<TakeQuizResponse>(runtimeUrl);
        Assert.Equal(quiz.Id, revised.Id);
        Assert.NotNull(revised.PublishedId);
        Assert.NotEqual(quiz.PublishedId, revised.PublishedId);
        Assert.Equal(request.Title, revised.Title);
        Assert.NotEqual(quiz.Questions[0].Id, Assert.Single(revised.Questions).Id);
        Assert.Equal(request.Questions[0].Text, revised.Questions[0].Text);

        await using var host = await HubClient.ConnectAsync(api, owner);
        await using var participant = await HubClient.ConnectAsync(api, participantUser);
        var sessionUrl = $"/api/quiz-sessions/{sessionId}";
        await (await participant.PostAsync($"{sessionUrl}/join")).ShouldHaveStatus(HttpStatusCode.OK);
        await (await host.PostAsync($"{sessionUrl}/start")).ShouldHaveStatus(HttpStatusCode.NoContent);
        await (await host.PostAsync($"{sessionUrl}/advance-question")).ShouldHaveStatus(HttpStatusCode.NoContent);
        var question = await participant.NextAsync(WebSocketEnum.MessageContentType.QuizSessionQuestionStarted);
        // The session stays on the copy that was published when it opened.
        Assert.Equal(playable.Questions[0].Id, question.GetProperty("questionId").GetInt32());
    }

    [Fact]
    public async Task Republish_RemovingAnAnsweredQuestion_PreservesTheResultAndGradesAnInProgressAttempt()
    {
        var owner = await api.CreateUserAsync();
        var user = await api.CreateUserAsync();
        var client = api.Client(owner);
        var quiz = await api.CreateQuizAsync(owner, questionCount: 2);
        var answered = await api.GetPublishedQuestionsAsync(quiz);
        var userClient = api.Client(user);
        var resultId = await (await userClient.PostAsJsonAsync("/api/results", await CorrectResultRequestAsync(quiz)))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);
        var kept = quiz.Questions[1];
        await (await client.PutAsJsonAsync($"/api/quizzes/{quiz.Id}/draft", new SaveQuizDraftRequest
        {
            Title = quiz.Title,
            SubjectId = quiz.SubjectId,
            IsPublic = true,
            Questions =
            [
                new SaveQuizDraftRequest.DraftQuestionRequest
                {
                    Id = kept.Id,
                    Text = kept.Text,
                    Answers = kept.Answers.Select(answer => new SaveQuizDraftRequest.DraftAnswerRequest
                    {
                        Id = answer.Id,
                        Text = answer.Text,
                        IsCorrect = answer.IsCorrect,
                    }).ToList(),
                },
            ],
        })).ShouldHaveStatus(HttpStatusCode.OK);

        await (await client.PostAsync($"/api/quizzes/{quiz.Id}/publish", null)).ShouldHaveStatus(HttpStatusCode.OK);

        var draft = await client.GetAsync<QuizResponse>($"/api/quizzes/{quiz.Id}/draft");
        Assert.False(draft.HasUnpublishedChanges);
        Assert.Equal(kept.Text, Assert.Single(draft.Questions).Text);
        Assert.Equal(1, (await GetQuizAsync(api.Client(), quiz.Id)).QuestionCount);
        var history = await userClient.GetAsync<ResultResponse>($"/api/results/{resultId}");
        Assert.Equal(2, history.ResultAnswers.Count);
        Assert.Equal(quiz.PublishedId, history.Quiz.PublishedId);
        Assert.Equal(answered.Select(question => question.Id), history.Quiz.Questions.Select(question => question.Id));

        var inProgress = await CorrectResultRequestAsync(quiz);
        inProgress.PublishedId = quiz.PublishedId;
        var submittedId = await (await userClient.PostAsJsonAsync("/api/results", inProgress))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);
        var submitted = await userClient.GetAsync<ResultResponse>($"/api/results/{submittedId}");
        Assert.Equal(history.MaxScore, submitted.MaxScore);
        Assert.Equal(history.Score, submitted.Score);
        Assert.Equal(history.Quiz.PublishedId, submitted.Quiz.PublishedId);
    }

    [Fact]
    public async Task GetForEdit_OwnerReturnsCorrectAnswers_OtherUserReturnsForbidden()
    {
        var owner = await api.CreateUserAsync();
        var other = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);

        var editable = await api.Client(owner).GetAsync<QuizResponse>($"/api/quizzes/{quiz.Id}/draft");
        Assert.Contains(editable.Questions[0].Answers, answer => answer.IsCorrect);
        Assert.Equal(TestApi.SeededSubjectId, editable.SubjectId);

        await api.Client(other).GetJsonAsync($"/api/quizzes/{quiz.Id}/draft", HttpStatusCode.Forbidden);
        await api.Client(owner).GetJsonAsync("/api/quizzes/999999/draft", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Duplicate_Quiz_CreatesPrivateDraftCopy()
    {
        var owner = await api.CreateUserAsync();
        var copier = await api.CreateUserAsync();
        var source = await api.CreateQuizAsync(owner);

        var client = api.Client(copier);
        var response = await client.PostAsync($"/api/quizzes/{source.Id}/duplicate", null);
        var copyId = await response.ShouldHaveStatus<int>(HttpStatusCode.Created);
        var copyUrl = $"/api/quizzes/{copyId}/draft";
        Assert.Equal(copyUrl, response.Headers.Location?.AbsolutePath);
        var copy = await client.GetAsync<QuizResponse>(copyUrl);

        Assert.NotEqual(source.Id, copy.Id);
        Assert.Equal("Draft", copy.Status);
        Assert.False(copy.IsPublic);
        Assert.Equal(copier.Id, copy.Owner.Id);
        Assert.EndsWith(" (Copy)", copy.Title);
        Assert.Null(copy.PublishedId);
        Assert.Null(copy.PublishedAt);
        Assert.Equal(source.Questions.Select(question => question.Text), copy.Questions.Select(question => question.Text));
        Assert.Empty(source.Questions.Select(question => question.Id).Intersect(copy.Questions.Select(question => question.Id)));
        Assert.Empty(source.Questions.SelectMany(question => question.Answers).Select(answer => answer.Id)
            .Intersect(copy.Questions.SelectMany(question => question.Answers).Select(answer => answer.Id)));
    }

    [Fact]
    public async Task Archive_AndVisibilityToggle_UpdatesAccessAndBlocksHosting()
    {
        var owner = await api.CreateUserAsync();
        var client = api.Client(owner);
        var quiz = await api.CreateQuizAsync(owner);

        var draftUrl = $"/api/quizzes/{quiz.Id}/draft";
        var hiddenId = await (await client.PatchAsJsonAsync($"/api/quizzes/{quiz.Id}/visibility",
            new UpdateQuizVisibilityRequest { IsPublic = false })).ShouldHaveStatus<int>(HttpStatusCode.OK);
        Assert.Equal(quiz.Id, hiddenId);
        var hidden = await client.GetAsync<QuizResponse>(draftUrl);
        Assert.False(hidden.IsPublic);

        var archivedId = await (await client.PostAsync($"/api/quizzes/{quiz.Id}/archive", null))
            .ShouldHaveStatus<int>(HttpStatusCode.OK);
        Assert.Equal(quiz.Id, archivedId);
        var archived = await client.GetAsync<QuizResponse>(draftUrl);
        Assert.Equal("Archived", archived.Status);

        await (await client.PostAsJsonAsync("/api/quiz-sessions", new { quizId = quiz.Id }))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Archive_PublishKeepsQuizArchivedAndReactivateKeepsUnpublishedDraft()
    {
        var owner = await api.CreateUserAsync();
        var client = api.Client(owner);
        var quiz = await api.CreateQuizAsync(owner, questionCount: 1);
        var quizUrl = $"/api/quizzes/{quiz.Id}";
        await (await client.PostAsync($"{quizUrl}/archive", null)).ShouldHaveStatus(HttpStatusCode.OK);

        var request = JsonSerializer.SerializeToNode(TestApi.QuizRequest(questionCount: 1))!.AsObject();
        var publishedTitle = request["title"]!.GetValue<string>();
        await (await client.PutAsJsonAsync($"{quizUrl}/draft", request)).ShouldHaveStatus(HttpStatusCode.OK);
        var outcome = await (await client.PostAsync($"{quizUrl}/publish", null))
            .ShouldHaveStatus<QuizPublishResponse>(HttpStatusCode.OK);
        var published = await client.GetAsync<QuizResponse>($"{quizUrl}/draft");
        Assert.Equal("Archived", published.Status);
        Assert.Equal(outcome.PublishedId, published.PublishedId);
        Assert.NotNull(published.PublishedId);
        Assert.NotEqual(quiz.PublishedId, published.PublishedId);
        await api.Client().GetJsonAsync(quizUrl, HttpStatusCode.NotFound);

        request["title"] = "Unpublished edits";
        request["questions"] = new JsonArray();
        await (await client.PutAsJsonAsync($"{quizUrl}/draft", request)).ShouldHaveStatus(HttpStatusCode.OK);
        var reactivatedId = await (await client.PostAsync($"{quizUrl}/reactivate", null))
            .ShouldHaveStatus<int>(HttpStatusCode.OK);
        Assert.Equal(quiz.Id, reactivatedId);
        Assert.Equal(publishedTitle, (await api.Client().GetAsync<TakeQuizResponse>(quizUrl)).Title);

        var editable = await client.GetAsync<QuizResponse>($"{quizUrl}/draft");
        Assert.Equal("Published", editable.Status);
        Assert.Equal(published.PublishedId, editable.PublishedId);
        Assert.True(editable.HasUnpublishedChanges);
        Assert.Equal("Unpublished edits", editable.Title);
    }

    [Fact]
    public async Task List_FilterByTagAndStatus_FiltersInSql()
    {
        var owner = await api.CreateUserAsync();
        var client = api.Client(owner);
        var uniqueTag = $"tag-{Guid.NewGuid():N}"[..16];

        var body = JsonSerializer.SerializeToNode(TestApi.QuizRequest())!.AsObject();
        body["tags"] = new JsonArray(uniqueTag);
        var createdId = await (await client.PostAsJsonAsync("/api/quizzes", body))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);

        Assert.Contains(createdId, await ListIdsAsync(api.Client(), $"/api/quizzes?tag={uniqueTag}"));
        Assert.DoesNotContain(createdId, await ListIdsAsync(api.Client(), $"/api/quizzes?tag=nonexistent-{uniqueTag}"));
        Assert.Contains(createdId, await ListIdsAsync(client, $"/api/quizzes/mine?status=Published&tag={uniqueTag}"));
    }

    [Fact]
    public async Task Create_InactiveSubject_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();
        var adminClient = api.Client(admin);
        var subjectId = await (await adminClient.PostAsJsonAsync("/api/subjects", new QuizMate.Contracts.Curriculum.Requests.CreateSubjectRequest
        {
            GradeId = TestApi.SeededGradeId,
            Name = $"Inactive {Guid.NewGuid():N}"[..18],
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);
        await (await adminClient.PostAsync($"/api/subjects/{subjectId}/toggle-active", null)).ShouldHaveStatus(HttpStatusCode.OK);

        var owner = await api.CreateUserAsync();
        var request = JsonSerializer.SerializeToNode(TestApi.QuizRequest())!.AsObject();
        request["subjectId"] = subjectId;
        await (await api.Client(owner).PostAsJsonAsync("/api/quizzes", request))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    #endregion

    [Fact]
    public async Task Publish_UnchangedDraft_KeepsTheCurrentPublishedCopy()
    {
        var owner = await api.CreateUserAsync();
        var quiz = await api.CreateQuizAsync(owner);
        var client = api.Client(owner);

        var outcome = await (await client.PostAsync($"/api/quizzes/{quiz.Id}/publish", null))
            .ShouldHaveStatus<QuizPublishResponse>(HttpStatusCode.OK);

        Assert.Equal("Succeeded", outcome.Status);
        Assert.Equal(quiz.PublishedId, outcome.PublishedId);
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.Equal(1, await context.Quizzes.CountAsync(candidate => candidate.OriginalQuizId == quiz.Id));
    }

    [Fact]
    public async Task UploadQuestionImage_OverTheSizeLimit_ReturnsBadRequest()
    {
        var client = api.Client(await api.CreateUserAsync());
        var png = Convert.FromBase64String(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==");
        var bytes = new byte[5 * 1024 * 1024 + 1];
        png.CopyTo(bytes, 0);
        var file = new ByteArrayContent(bytes);
        file.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        using var upload = new MultipartFormDataContent { { file, "file", "large.png" } };

        var problem = await (await client.PostAsync("/api/quizzes/question-images", upload))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);

        Assert.Equal("Images must be 5 MB or smaller.", problem.Str("detail"));
    }

    [Fact]
    public async Task Delete_Quiz_CleansUpOnlyUnreferencedQuestionImages()
    {
        var owner = await api.CreateUserAsync();
        var client = api.Client(owner);
        var retiredImage = await UploadQuestionImageAsync();
        var sharedImage = await UploadQuestionImageAsync();

        var deleted = JsonSerializer.SerializeToNode(TestApi.QuizRequest())!.AsObject();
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

    [Fact]
    public async Task PublishValidation_EmptyFillInTheBlank_ReturnsSingleAcceptedAnswerError()
    {
        var owner = await api.CreateUserAsync();
        var client = api.Client(owner);
        var draft = await (await client.PostAsJsonAsync("/api/quizzes/drafts", new SaveQuizDraftRequest
        {
            Title = $"FITB Empty {Guid.NewGuid():N}"[..22],
            SubjectId = TestApi.SeededSubjectId,
            IsPublic = false,
            Difficulty = "Beginner",
            PassingScore = 50,
            Questions =
            [
                new SaveQuizDraftRequest.DraftQuestionRequest
                {
                    Text = "Capital of Vietnam is ___",
                    QuestionType = "FillInTheBlank",
                    Points = 1,
                    TimeLimitSeconds = 30,
                    Answers = [],
                },
            ],
        })).ShouldHaveStatus<SaveQuizDraftResponse>(HttpStatusCode.OK);

        var check = await client.GetAsync<QuizPublishValidationResponse>($"/api/quizzes/{draft.Id}/publish-validation");
        Assert.False(check.IsValid);
        var answerErrors = check.Errors.Where(error => error.Field == "answers").Select(error => error.Message).ToList();
        Assert.Equal(["A fill-in-the-blank question must have at least 1 accepted answer."], answerErrors);
    }
}
