using System.Net;
using System.Net.Http.Json;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.QuestionBank.Requests;
using QuizMate.Contracts.QuestionBank.Responses;
using QuizMate.Contracts.QuizImages.Responses;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Enums;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

/// <summary>
/// The question bank keeps reusable questions per teacher. Teachers and admins manage their own items, read public items of
/// others, import items into a quiz draft as copies, and generate a draft quiz from an exam matrix of topic, cognitive level
/// and question type rules.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class QuestionBankTests(QuizMateApiFactory api)
{
    #region Helpers

    private sealed record OwnSubject(int SubjectId, int[] TopicIds);

    private Task<TestUser> CreateTeacherAsync() => api.CreateUserAsync("teacher", PersonaType.Teacher);

    /// <summary>
    /// Other tests add public bank items to the seeded subject, so tests that count items or draw from the bank use a subject
    /// and official topics of their own.
    /// </summary>
    private async Task<OwnSubject> CreateSubjectWithTopicsAsync(int topicCount = 2)
    {
        var admin = await api.CreateAdminAsync();
        var adminClient = api.Client(admin);
        var subjectId = await (await adminClient.PostAsJsonAsync("/api/subjects", new CreateSubjectRequest
        {
            GradeId = TestApi.SeededGradeId,
            Name = $"Bank {Guid.NewGuid():N}"[..16],
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        var topicIds = new int[topicCount];
        for (var index = 0; index < topicCount; index++)
        {
            topicIds[index] = await (await adminClient.PostAsJsonAsync("/api/topics", new CreateTopicRequest
            {
                SubjectId = subjectId,
                Name = $"Topic {index} {Guid.NewGuid():N}"[..20],
            })).ShouldHaveStatus<int>(HttpStatusCode.Created);
        }

        return new OwnSubject(subjectId, topicIds);
    }

    private static CreateQuestionBankItemRequest ItemRequest(int? subjectId = null
        , int? topicId = null
        , CognitiveLevel level = CognitiveLevel.Understand
        , QuestionType type = QuestionType.SingleChoice
        , bool isPublic = false
        , string? text = null) => new()
        {
            SubjectId = subjectId ?? TestApi.SeededSubjectId,
            TopicId = topicId ?? (subjectId == null ? TestApi.SeededTopicId : null),
            IsPublic = isPublic,
            QuestionType = type,
            CognitiveLevel = level,
            Text = text ?? $"Bank question {Guid.NewGuid():N}?",
            Explanation = "Because.",
            Answers = type == QuestionType.MultipleChoice
                ? new List<QuestionBankAnswerRequest>
                {
                    new() { Text = "Right A", IsCorrect = true },
                    new() { Text = "Right B", IsCorrect = true },
                    new() { Text = "Wrong", IsCorrect = false },
                }
                : new List<QuestionBankAnswerRequest>
                {
                    new() { Text = "Right", IsCorrect = true },
                    new() { Text = "Wrong", IsCorrect = false },
                },
        };

    private static UpdateQuestionBankItemRequest UpdateRequest(QuestionBankItemResponse item
        , string? text = null
        , uint? expectedVersion = null) => new()
        {
            SubjectId = item.SubjectId,
            TopicId = item.TopicId,
            IsPublic = item.IsPublic,
            QuestionType = Enum.Parse<QuestionType>(item.QuestionType),
            CognitiveLevel = Enum.Parse<CognitiveLevel>(item.CognitiveLevel),
            Text = text ?? item.Text,
            Points = item.Points,
            Explanation = item.Explanation,
            Tags = item.Tags,
            Answers = item.Answers.Select(answer => new QuestionBankAnswerRequest
            {
                Text = answer.Text,
                IsCorrect = answer.IsCorrect,
                Explanation = answer.Explanation,
            }).ToList(),
            ExpectedVersion = expectedVersion,
        };

    private async Task<int> CreateItemAsync(TestUser owner, CreateQuestionBankItemRequest request) =>
        await (await api.Client(owner).PostAsJsonAsync("/api/question-bank", request))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);

    private Task<QuestionBankItemResponse> GetItemAsync(TestUser user, int id) =>
        api.Client(user).GetAsync<QuestionBankItemResponse>($"/api/question-bank/{id}");

    private Task<PagingResult<QuestionBankItemResponse>> ListAsync(TestUser user, string query) =>
        api.Client(user).GetAsync<PagingResult<QuestionBankItemResponse>>($"/api/question-bank?pageSize=100&{query}");

    private Task<HttpResponseMessage> ImportAsync(TestUser user, int quizId, params int[] itemIds) =>
        api.Client(user).PostAsJsonAsync($"/api/quizzes/{quizId}/questions/import-from-bank", new ImportFromBankRequest
        {
            QuestionBankItemIds = itemIds.ToList(),
        });

    private static GenerateQuizFromMatrixRequest MatrixRequest(int subjectId, params ExamMatrixRuleRequest[] rules) => new()
    {
        Title = $"Matrix {Guid.NewGuid():N}"[..16],
        Description = "Generated from the question bank",
        EducationStage = EducationStage.UpperSecondary,
        SubjectId = subjectId,
        Difficulty = "Intermediate",
        PassingScore = 60,
        Rules = rules.ToList(),
    };

    private static ExamMatrixRuleRequest Rule(int topicId, CognitiveLevel? level, int count) => new()
    {
        TopicId = topicId,
        CognitiveLevel = level,
        Count = count,
    };

    private Task<HttpResponseMessage> GenerateAsync(TestUser? user, GenerateQuizFromMatrixRequest request) =>
        api.Client(user).PostAsJsonAsync("/api/quizzes/generate-from-matrix", request);

    #endregion

    #region Happy cases

    [Fact]
    public async Task CreateItem_Teacher_StoresItemAndReadsItBack()
    {
        var teacher = await CreateTeacherAsync();
        var request = ItemRequest(level: CognitiveLevel.Analyze, type: QuestionType.MultipleChoice);
        request.Tags = [" algebra ", "Algebra", "geometry", " "];

        var id = await CreateItemAsync(teacher, request);
        var item = await GetItemAsync(teacher, id);

        Assert.Equal(teacher.Id, item.OwnerId);
        Assert.False(item.IsPublic);
        Assert.Equal(TestApi.SeededSubjectId, item.SubjectId);
        Assert.Equal(TestApi.SeededTopicId, item.TopicId);
        Assert.Equal(nameof(CognitiveLevel.Analyze), item.CognitiveLevel);
        Assert.Equal(nameof(QuestionType.MultipleChoice), item.QuestionType);
        Assert.Equal(request.Text, item.Text);
        Assert.Equal("Because.", item.Explanation);
        Assert.Equal(new[] { "algebra", "geometry" }, item.Tags);
        Assert.Equal(["Right A", "Right B", "Wrong"], item.Answers.Select(answer => answer.Text));
        Assert.Equal([true, true, false], item.Answers.Select(answer => answer.IsCorrect));
    }

    [Fact]
    public async Task List_MineScope_FiltersBySubjectTopicCognitiveLevelAndType()
    {
        var subject = await CreateSubjectWithTopicsAsync();
        var (first, second) = (subject.TopicIds[0], subject.TopicIds[1]);
        var teacher = await CreateTeacherAsync();
        await CreateItemAsync(teacher, ItemRequest(subject.SubjectId, first, CognitiveLevel.Apply));
        var multipleChoiceId = await CreateItemAsync(teacher
            , ItemRequest(subject.SubjectId, first, CognitiveLevel.Apply, QuestionType.MultipleChoice));
        await CreateItemAsync(teacher, ItemRequest(subject.SubjectId, first, CognitiveLevel.Remember));
        await CreateItemAsync(teacher, ItemRequest(subject.SubjectId, second, CognitiveLevel.Apply));
        // Another subject's item never shows under this subject.
        await CreateItemAsync(teacher, ItemRequest(level: CognitiveLevel.Apply));

        var bySubject = await ListAsync(teacher, $"subjectId={subject.SubjectId}");
        var byTopic = await ListAsync(teacher, $"subjectId={subject.SubjectId}&topicId={first}");
        var byLevel = await ListAsync(teacher, $"subjectId={subject.SubjectId}&topicId={first}&cognitiveLevel=Apply");
        var byType = await ListAsync(teacher
            , $"subjectId={subject.SubjectId}&topicId={first}&cognitiveLevel=Apply&questionType=MultipleChoice");
        var everything = await ListAsync(teacher, "scope=mine");

        Assert.Equal(4, bySubject.TotalCount);
        Assert.Equal(3, byTopic.TotalCount);
        Assert.All(byTopic.Items, item => Assert.Equal(first, item.TopicId));
        Assert.Equal(2, byLevel.TotalCount);
        Assert.All(byLevel.Items, item => Assert.Equal(nameof(CognitiveLevel.Apply), item.CognitiveLevel));
        Assert.Equal(multipleChoiceId, Assert.Single(byType.Items).Id);
        Assert.Equal(5, everything.TotalCount);
    }

    [Fact]
    public async Task List_Scopes_ShowPublicItemsAndHideOtherTeachersPrivateItems()
    {
        var subject = await CreateSubjectWithTopicsAsync(topicCount: 1);
        var author = await CreateTeacherAsync();
        var reader = await CreateTeacherAsync();
        var authorPrivate = await CreateItemAsync(author, ItemRequest(subject.SubjectId, isPublic: false));
        var authorPublic = await CreateItemAsync(author, ItemRequest(subject.SubjectId, isPublic: true));
        var readerPrivate = await CreateItemAsync(reader, ItemRequest(subject.SubjectId, isPublic: false));

        var mineByDefault = await ListAsync(reader, $"subjectId={subject.SubjectId}");
        var all = await ListAsync(reader, $"scope=all&subjectId={subject.SubjectId}");
        var publicOnly = await ListAsync(reader, $"scope=public&subjectId={subject.SubjectId}");
        var authorMine = await ListAsync(author, $"scope=mine&subjectId={subject.SubjectId}");

        Assert.Equal([readerPrivate], mineByDefault.Items.Select(item => item.Id));
        Assert.Equal([authorPublic, readerPrivate], all.Items.Select(item => item.Id).Order());
        Assert.DoesNotContain(authorPrivate, all.Items.Select(item => item.Id));
        Assert.Equal([authorPublic], publicOnly.Items.Select(item => item.Id));
        Assert.Equal([authorPrivate, authorPublic], authorMine.Items.Select(item => item.Id).Order());
    }

    [Fact]
    public async Task GetById_OtherTeachersPublicItem_ReturnsItem()
    {
        var author = await CreateTeacherAsync();
        var reader = await CreateTeacherAsync();
        var id = await CreateItemAsync(author, ItemRequest(isPublic: true));

        var item = await GetItemAsync(reader, id);

        Assert.Equal(author.Id, item.OwnerId);
        Assert.True(item.IsPublic);
    }

    [Fact]
    public async Task Update_Owner_ChangesItemAndVersion()
    {
        var teacher = await CreateTeacherAsync();
        var id = await CreateItemAsync(teacher, ItemRequest());
        var before = await GetItemAsync(teacher, id);
        var request = UpdateRequest(before, text: "Updated bank question?", expectedVersion: before.Version);
        request.CognitiveLevel = CognitiveLevel.Remember;
        request.IsPublic = true;

        var updatedId = await (await api.Client(teacher).PutAsJsonAsync($"/api/question-bank/{id}", request))
            .ShouldHaveStatus<int>(HttpStatusCode.OK);
        var after = await GetItemAsync(teacher, id);

        Assert.Equal(id, updatedId);
        Assert.Equal("Updated bank question?", after.Text);
        Assert.Equal(nameof(CognitiveLevel.Remember), after.CognitiveLevel);
        Assert.True(after.IsPublic);
        Assert.NotEqual(before.Version, after.Version);
    }

    [Fact]
    public async Task Update_Admin_CanModifyAnotherTeachersPrivateItem()
    {
        var teacher = await CreateTeacherAsync();
        var admin = await api.CreateAdminAsync();
        var id = await CreateItemAsync(teacher, ItemRequest());
        var before = await GetItemAsync(admin, id);

        await (await api.Client(admin).PutAsJsonAsync($"/api/question-bank/{id}", UpdateRequest(before, text: "Edited by admin?")))
            .ShouldHaveStatus(HttpStatusCode.OK);

        var after = await GetItemAsync(teacher, id);
        Assert.Equal("Edited by admin?", after.Text);
        Assert.Equal(teacher.Id, after.OwnerId);
    }

    [Fact]
    public async Task UpdateAndDelete_Item_CleanUpItsReplacedImages()
    {
        var teacher = await CreateTeacherAsync();
        var client = api.Client(teacher);
        var replacedImage = await UploadImageAsync();
        var deletedImage = await UploadImageAsync();
        var request = ItemRequest();
        request.ImageUrl = replacedImage;
        var id = await CreateItemAsync(teacher, request);

        var update = UpdateRequest(await GetItemAsync(teacher, id));
        update.ImageUrl = deletedImage;
        await (await client.PutAsJsonAsync($"/api/question-bank/{id}", update)).ShouldHaveStatus(HttpStatusCode.OK);

        Assert.False(api.Images.Exists(replacedImage));
        Assert.True(api.Images.Exists(deletedImage));

        await (await client.DeleteAsync($"/api/question-bank/{id}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        Assert.False(api.Images.Exists(deletedImage));

        async Task<string> UploadImageAsync()
        {
            using var file = TestApi.PngUpload();
            return (await (await client.PostAsync("/api/quizzes/question-images", file))
                .ShouldHaveStatus<ThumbnailResponse>(HttpStatusCode.OK)).ThumbnailUrl;
        }
    }

    [Fact]
    public async Task Delete_Owner_RemovesItem()
    {
        var teacher = await CreateTeacherAsync();
        var id = await CreateItemAsync(teacher, ItemRequest());

        await (await api.Client(teacher).DeleteAsync($"/api/question-bank/{id}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        await api.Client(teacher).GetJsonAsync($"/api/question-bank/{id}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ImportFromBank_CopiesItemsIntoDraft_AndLaterBankChangesDoNotAffectTheDraft()
    {
        var teacher = await CreateTeacherAsync();
        var otherTeacher = await CreateTeacherAsync();
        var quiz = await api.CreateQuizAsync(teacher, questionCount: 2, isPublic: false);
        var ownRequest = ItemRequest(level: CognitiveLevel.Analyze, type: QuestionType.MultipleChoice);
        var ownId = await CreateItemAsync(teacher, ownRequest);
        var publicRequest = ItemRequest(level: CognitiveLevel.Remember, isPublic: true);
        var publicId = await CreateItemAsync(otherTeacher, publicRequest);

        var import = await (await ImportAsync(teacher, quiz.Id, ownId, publicId))
            .ShouldHaveStatus<SaveQuizDraftResponse>(HttpStatusCode.OK);

        Assert.Equal(quiz.Id, import.Id);
        Assert.Equal(4, import.Questions.Count);
        Assert.Equal(quiz.PublishedId != null, import.HasUnpublishedChanges);

        var draft = await api.Client(teacher).GetAsync<QuizResponse>($"/api/quizzes/{quiz.Id}/draft");
        Assert.Equal(4, draft.Questions.Count);
        var copied = Assert.Single(draft.Questions, question => question.Text == ownRequest.Text);
        Assert.Equal(nameof(QuestionType.MultipleChoice), copied.QuestionType);
        Assert.Equal(nameof(CognitiveLevel.Analyze), copied.CognitiveLevel);
        Assert.Equal(TestApi.SeededTopicId, copied.TopicId);
        Assert.Equal(["Right A", "Right B", "Wrong"], copied.Answers.Select(answer => answer.Text));
        Assert.Equal([true, true, false], copied.Answers.Select(answer => answer.IsCorrect));
        var copiedPublic = Assert.Single(draft.Questions, question => question.Text == publicRequest.Text);

        // Copy-on-use: editing or deleting the bank items afterwards leaves the draft questions as they were imported.
        var ownItem = await GetItemAsync(teacher, ownId);
        await (await api.Client(teacher).PutAsJsonAsync($"/api/question-bank/{ownId}", UpdateRequest(ownItem, text: "Changed in the bank?")))
            .ShouldHaveStatus(HttpStatusCode.OK);
        await (await api.Client(otherTeacher).DeleteAsync($"/api/question-bank/{publicId}"))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        var after = await api.Client(teacher).GetAsync<QuizResponse>($"/api/quizzes/{quiz.Id}/draft");
        Assert.Equal(4, after.Questions.Count);
        Assert.DoesNotContain(after.Questions, question => question.Text == "Changed in the bank?");
        var unchanged = Assert.Single(after.Questions, question => question.Id == copied.Id);
        Assert.Equal(ownRequest.Text, unchanged.Text);
        Assert.Equal(copied.Answers.Select(answer => answer.Id), unchanged.Answers.Select(answer => answer.Id));
        var stillThere = Assert.Single(after.Questions, question => question.Id == copiedPublic.Id);
        Assert.Equal(publicRequest.Text, stillThere.Text);
    }

    [Fact]
    public async Task GenerateFromMatrix_PicksTheRequestedTopicAndCognitiveLevelDistribution()
    {
        var subject = await CreateSubjectWithTopicsAsync();
        var (first, second) = (subject.TopicIds[0], subject.TopicIds[1]);
        var teacher = await CreateTeacherAsync();
        for (var index = 0; index < 3; index++)
        {
            await CreateItemAsync(teacher, ItemRequest(subject.SubjectId, first, CognitiveLevel.Remember));
            await CreateItemAsync(teacher, ItemRequest(subject.SubjectId, second, CognitiveLevel.Understand));
        }
        await CreateItemAsync(teacher, ItemRequest(subject.SubjectId, first, CognitiveLevel.Apply));
        var request = MatrixRequest(subject.SubjectId
            , Rule(first, CognitiveLevel.Remember, 2)
            , Rule(second, CognitiveLevel.Understand, 3));
        request.PrimaryTopicId = first;

        var quizId = await (await GenerateAsync(teacher, request)).ShouldHaveStatus<int>(HttpStatusCode.Created);
        var quiz = await api.Client(teacher).GetAsync<QuizResponse>($"/api/quizzes/{quizId}/draft");

        Assert.Equal(request.Title, quiz.Title);
        Assert.Equal(nameof(QuizStatus.Draft), quiz.Status);
        Assert.Null(quiz.PublishedId);
        Assert.False(quiz.IsPublic);
        Assert.Equal(subject.SubjectId, quiz.SubjectId);
        Assert.Equal(first, quiz.PrimaryTopicId);
        Assert.Equal(teacher.Id, quiz.Owner.Id);
        Assert.Equal(5, quiz.Questions.Count);
        Assert.Equal(2, quiz.Questions.Count(question =>
            question.TopicId == first && question.CognitiveLevel == nameof(CognitiveLevel.Remember)));
        Assert.Equal(3, quiz.Questions.Count(question =>
            question.TopicId == second && question.CognitiveLevel == nameof(CognitiveLevel.Understand)));
        Assert.Equal(5, quiz.Questions.Select(question => question.Text).Distinct().Count());
    }

    [Fact]
    public async Task OmittedScope_ListsOwnItemsButMatrixIncludesPublicItems()
    {
        var subject = await CreateSubjectWithTopicsAsync(topicCount: 1);
        var author = await CreateTeacherAsync();
        var teacher = await CreateTeacherAsync();
        var topicId = subject.TopicIds[0];
        await CreateItemAsync(author, ItemRequest(subject.SubjectId, topicId, CognitiveLevel.Analyze, isPublic: true));

        Assert.Empty((await ListAsync(teacher, $"subjectId={subject.SubjectId}")).Items);
        var response = await api.Client(teacher).PostAsJsonAsync("/api/quizzes/generate-from-matrix", new
        {
            title = "Default scope",
            subjectId = subject.SubjectId,
            difficulty = "Intermediate",
            rules = new[] { Rule(topicId, CognitiveLevel.Analyze, 1) },
        });
        await response.ShouldHaveStatus<int>(HttpStatusCode.Created);

        var mine = MatrixRequest(subject.SubjectId, Rule(topicId, CognitiveLevel.Analyze, 1));
        mine.Scope = "MiNe";
        await (await GenerateAsync(teacher, mine)).ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task GenerateFromMatrix_PublicItemsOfOtherTeachersCanBeUsed()
    {
        var subject = await CreateSubjectWithTopicsAsync(topicCount: 1);
        var topicId = subject.TopicIds[0];
        var author = await CreateTeacherAsync();
        var teacher = await CreateTeacherAsync();
        var publicRequest = ItemRequest(subject.SubjectId, topicId, CognitiveLevel.Analyze, isPublic: true);
        await CreateItemAsync(author, publicRequest);

        var quizId = await (await GenerateAsync(teacher, MatrixRequest(subject.SubjectId, Rule(topicId, CognitiveLevel.Analyze, 1))))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);
        var quiz = await api.Client(teacher).GetAsync<QuizResponse>($"/api/quizzes/{quizId}/draft");

        Assert.Equal(publicRequest.Text, Assert.Single(quiz.Questions).Text);
    }

    [Fact]
    public async Task DeleteQuiz_WithImageImportedFromBank_KeepsTheBankItemImage()
    {
        var teacher = await CreateTeacherAsync();
        var otherTeacher = await CreateTeacherAsync();
        var client = api.Client(teacher);
        using var file = TestApi.PngUpload();
        var imageUrl = (await (await client.PostAsync("/api/quizzes/question-images", file))
            .ShouldHaveStatus<ThumbnailResponse>(HttpStatusCode.OK)).ThumbnailUrl;
        var publicId = Path.GetFileNameWithoutExtension(imageUrl);
        var itemRequest = ItemRequest(isPublic: true);
        itemRequest.ImageUrl = imageUrl;
        var itemId = await CreateItemAsync(teacher, itemRequest);
        var quiz = await api.CreateQuizAsync(teacher, questionCount: 1, isPublic: false);
        await (await ImportAsync(teacher, quiz.Id, itemId)).ShouldHaveStatus(HttpStatusCode.OK);

        await (await client.DeleteAsync($"/api/quizzes/{quiz.Id}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        Assert.True(api.Images.Exists(imageUrl));
        Assert.Equal(imageUrl, (await GetItemAsync(teacher, itemId)).ImageUrl);
        await (await api.Client(otherTeacher).DeleteAsync($"/api/quizzes/question-images/{publicId}"))
            .ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.DeleteAsync($"/api/quizzes/question-images/{publicId}"))
            .ShouldHaveStatus(HttpStatusCode.Conflict);
        Assert.True(api.Images.Exists(imageUrl));
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task List_Anonymous_ReturnsUnauthorized()
    {
        var response = await api.Client().GetAsync("/api/question-bank");

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task List_Student_ReturnsForbidden()
    {
        var student = await api.CreateUserAsync("student");

        var response = await api.Client(student).GetAsync("/api/question-bank");

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task CreateItem_Student_ReturnsForbidden()
    {
        var student = await api.CreateUserAsync("student");

        var response = await api.Client(student).PostAsJsonAsync("/api/question-bank", ItemRequest());

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task CreateItem_UnknownSubject_ReturnsNotFound()
    {
        var teacher = await CreateTeacherAsync();

        var response = await api.Client(teacher).PostAsJsonAsync("/api/question-bank", ItemRequest(subjectId: int.MaxValue));

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GetById_OtherTeachersPrivateItem_ReturnsNotFound()
    {
        var author = await CreateTeacherAsync();
        var reader = await CreateTeacherAsync();
        var id = await CreateItemAsync(author, ItemRequest(isPublic: false));

        await api.Client(reader).GetJsonAsync($"/api/question-bank/{id}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GetById_UnknownItem_ReturnsNotFound()
    {
        var teacher = await CreateTeacherAsync();

        await api.Client(teacher).GetJsonAsync($"/api/question-bank/{int.MaxValue}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Update_OtherTeachersPublicItem_ReturnsForbidden()
    {
        var author = await CreateTeacherAsync();
        var intruder = await CreateTeacherAsync();
        var id = await CreateItemAsync(author, ItemRequest(isPublic: true));
        var item = await GetItemAsync(intruder, id);

        var response = await api.Client(intruder).PutAsJsonAsync($"/api/question-bank/{id}", UpdateRequest(item, text: "Hijacked?"));

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.Equal(item.Text, (await GetItemAsync(author, id)).Text);
    }

    [Fact]
    public async Task Update_OtherTeachersPrivateItem_ReturnsNotFound()
    {
        var author = await CreateTeacherAsync();
        var intruder = await CreateTeacherAsync();
        var id = await CreateItemAsync(author, ItemRequest(isPublic: false));
        var item = await GetItemAsync(author, id);

        var response = await api.Client(intruder).PutAsJsonAsync($"/api/question-bank/{id}", UpdateRequest(item, text: "Hijacked?"));

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
        Assert.Equal(item.Text, (await GetItemAsync(author, id)).Text);
    }

    [Fact]
    public async Task Update_StaleExpectedVersion_ReturnsConflict()
    {
        var teacher = await CreateTeacherAsync();
        var id = await CreateItemAsync(teacher, ItemRequest());
        var original = await GetItemAsync(teacher, id);
        await (await api.Client(teacher).PutAsJsonAsync($"/api/question-bank/{id}"
                , UpdateRequest(original, text: "First edit?", expectedVersion: original.Version)))
            .ShouldHaveStatus(HttpStatusCode.OK);

        var response = await api.Client(teacher).PutAsJsonAsync($"/api/question-bank/{id}"
            , UpdateRequest(original, text: "Second edit?", expectedVersion: original.Version));

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
        Assert.Equal("First edit?", (await GetItemAsync(teacher, id)).Text);
    }

    [Fact]
    public async Task Update_UnknownItem_ReturnsNotFound()
    {
        var teacher = await CreateTeacherAsync();
        var id = await CreateItemAsync(teacher, ItemRequest());
        var item = await GetItemAsync(teacher, id);

        var response = await api.Client(teacher).PutAsJsonAsync($"/api/question-bank/{int.MaxValue}", UpdateRequest(item));

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Delete_OtherTeachersPublicItem_ReturnsForbidden()
    {
        var author = await CreateTeacherAsync();
        var intruder = await CreateTeacherAsync();
        var id = await CreateItemAsync(author, ItemRequest(isPublic: true));

        var response = await api.Client(intruder).DeleteAsync($"/api/question-bank/{id}");

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        await GetItemAsync(author, id);
    }

    [Fact]
    public async Task Delete_OtherTeachersPrivateItem_ReturnsNotFound()
    {
        var author = await CreateTeacherAsync();
        var intruder = await CreateTeacherAsync();
        var id = await CreateItemAsync(author, ItemRequest(isPublic: false));

        var response = await api.Client(intruder).DeleteAsync($"/api/question-bank/{id}");

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
        await GetItemAsync(author, id);
    }

    [Fact]
    public async Task ImportFromBank_IntoAnotherTeachersQuiz_ReturnsForbidden()
    {
        var owner = await CreateTeacherAsync();
        var intruder = await CreateTeacherAsync();
        var quiz = await api.CreateQuizAsync(owner, questionCount: 2, isPublic: false);
        var itemId = await CreateItemAsync(intruder, ItemRequest());

        var response = await ImportAsync(intruder, quiz.Id, itemId);

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        var draft = await api.Client(owner).GetAsync<QuizResponse>($"/api/quizzes/{quiz.Id}/draft");
        Assert.Equal(2, draft.Questions.Count);
    }

    [Fact]
    public async Task ImportFromBank_OtherTeachersPrivateItem_ReturnsNotFound()
    {
        var teacher = await CreateTeacherAsync();
        var author = await CreateTeacherAsync();
        var quiz = await api.CreateQuizAsync(teacher, questionCount: 2, isPublic: false);
        var ownId = await CreateItemAsync(teacher, ItemRequest());
        var privateId = await CreateItemAsync(author, ItemRequest(isPublic: false));

        var response = await ImportAsync(teacher, quiz.Id, ownId, privateId);

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
        var draft = await api.Client(teacher).GetAsync<QuizResponse>($"/api/quizzes/{quiz.Id}/draft");
        Assert.Equal(2, draft.Questions.Count);
    }

    [Fact]
    public async Task ImportFromBank_UnknownQuiz_ReturnsNotFound()
    {
        var teacher = await CreateTeacherAsync();
        var itemId = await CreateItemAsync(teacher, ItemRequest());

        var response = await ImportAsync(teacher, int.MaxValue, itemId);

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ImportFromBank_StaleDraftVersion_ReturnsConflict()
    {
        var teacher = await CreateTeacherAsync();
        var quiz = await api.CreateQuizAsync(teacher, questionCount: 1, isPublic: false);
        var firstId = await CreateItemAsync(teacher, ItemRequest());
        var secondId = await CreateItemAsync(teacher, ItemRequest());
        var first = await (await ImportAsync(teacher, quiz.Id, firstId)).ShouldHaveStatus<SaveQuizDraftResponse>(HttpStatusCode.OK);
        await (await api.Client(teacher).PostAsJsonAsync($"/api/quizzes/{quiz.Id}/questions/import-from-bank", new ImportFromBankRequest
        {
            QuestionBankItemIds = [secondId],
            ExpectedDraftVersion = first.DraftVersion,
        })).ShouldHaveStatus(HttpStatusCode.OK);

        var response = await api.Client(teacher).PostAsJsonAsync($"/api/quizzes/{quiz.Id}/questions/import-from-bank", new ImportFromBankRequest
        {
            QuestionBankItemIds = [secondId],
            ExpectedDraftVersion = first.DraftVersion,
        });

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
        var draft = await api.Client(teacher).GetAsync<QuizResponse>($"/api/quizzes/{quiz.Id}/draft");
        Assert.Equal(3, draft.Questions.Count);
    }

    [Fact]
    public async Task ImportFromBank_Student_ReturnsForbidden()
    {
        var teacher = await CreateTeacherAsync();
        var student = await api.CreateUserAsync("student");
        var quiz = await api.CreateQuizAsync(teacher, questionCount: 1, isPublic: true);
        var itemId = await CreateItemAsync(teacher, ItemRequest(isPublic: true));

        var response = await ImportAsync(student, quiz.Id, itemId);

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task ImportFromBank_ItemFromDifferentSubject_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();
        var otherSubject = await CreateSubjectWithTopicsAsync(topicCount: 1);
        var quiz = await api.CreateQuizAsync(teacher, questionCount: 1, isPublic: false);
        var otherItemId = await CreateItemAsync(teacher, ItemRequest(otherSubject.SubjectId, otherSubject.TopicIds[0]));

        var response = await ImportAsync(teacher, quiz.Id, otherItemId);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Create_InactiveTopic_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();
        var subject = await CreateSubjectWithTopicsAsync(topicCount: 1);
        var topicId = subject.TopicIds[0];
        await (await api.Client(admin).PostAsync($"/api/topics/{topicId}/toggle-active", null))
            .ShouldHaveStatus(HttpStatusCode.OK);

        var teacher = await CreateTeacherAsync();
        var response = await api.Client(teacher).PostAsJsonAsync("/api/question-bank", ItemRequest(subject.SubjectId, topicId));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task GenerateFromMatrix_UnknownCurriculum_ReturnsNotFound()
    {
        var teacher = await CreateTeacherAsync();
        var request = MatrixRequest(TestApi.SeededSubjectId, Rule(TestApi.SeededTopicId, null, 1));
        request.CurriculumId = int.MaxValue;

        var response = await GenerateAsync(teacher, request);

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GenerateFromMatrix_UnknownGrade_ReturnsNotFound()
    {
        var teacher = await CreateTeacherAsync();
        var request = MatrixRequest(TestApi.SeededSubjectId, Rule(TestApi.SeededTopicId, null, 1));
        request.GradeId = int.MaxValue;

        var response = await GenerateAsync(teacher, request);

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GenerateFromMatrix_NotEnoughBankQuestions_ReturnsBadRequest()
    {
        var subject = await CreateSubjectWithTopicsAsync(topicCount: 1);
        var topicId = subject.TopicIds[0];
        var teacher = await CreateTeacherAsync();
        await CreateItemAsync(teacher, ItemRequest(subject.SubjectId, topicId, CognitiveLevel.Apply));

        var response = await GenerateAsync(teacher, MatrixRequest(subject.SubjectId, Rule(topicId, CognitiveLevel.Apply, 2)));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task GenerateFromMatrix_RulesNeverReuseAQuestion_ReturnsBadRequestWhenTheBankRunsOut()
    {
        var subject = await CreateSubjectWithTopicsAsync(topicCount: 1);
        var topicId = subject.TopicIds[0];
        var teacher = await CreateTeacherAsync();
        await CreateItemAsync(teacher, ItemRequest(subject.SubjectId, topicId, CognitiveLevel.Remember));
        await CreateItemAsync(teacher, ItemRequest(subject.SubjectId, topicId, CognitiveLevel.Apply));

        // The first rule takes both items, so the second finds nothing left to pick.
        var response = await GenerateAsync(teacher, MatrixRequest(subject.SubjectId
            , Rule(topicId, null, 2)
            , Rule(topicId, CognitiveLevel.Remember, 1)));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task GenerateFromMatrix_OtherTeachersPrivateItemsAreNotUsed_ReturnsBadRequest()
    {
        var subject = await CreateSubjectWithTopicsAsync(topicCount: 1);
        var topicId = subject.TopicIds[0];
        var author = await CreateTeacherAsync();
        var teacher = await CreateTeacherAsync();
        await CreateItemAsync(author, ItemRequest(subject.SubjectId, topicId, CognitiveLevel.Analyze, isPublic: false));

        var response = await GenerateAsync(teacher, MatrixRequest(subject.SubjectId, Rule(topicId, CognitiveLevel.Analyze, 1)));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task GenerateFromMatrix_UnknownSubject_ReturnsNotFound()
    {
        var teacher = await CreateTeacherAsync();

        var response = await GenerateAsync(teacher, MatrixRequest(int.MaxValue, new ExamMatrixRuleRequest { Count = 1 }));

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GenerateFromMatrix_Student_ReturnsForbidden()
    {
        var student = await api.CreateUserAsync("student");

        var response = await GenerateAsync(student
            , MatrixRequest(TestApi.SeededSubjectId, new ExamMatrixRuleRequest { TopicId = TestApi.SeededTopicId, Count = 1 }));

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GenerateFromMatrix_Anonymous_ReturnsUnauthorized()
    {
        var response = await GenerateAsync(null
            , MatrixRequest(TestApi.SeededSubjectId, new ExamMatrixRuleRequest { TopicId = TestApi.SeededTopicId, Count = 1 }));

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    #endregion

    #region Validation

    [Fact]
    public async Task CreateItem_NoAnswers_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();
        var request = ItemRequest();
        request.Answers = [];

        var response = await api.Client(teacher).PostAsJsonAsync("/api/question-bank", request);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task CreateItem_EmptyText_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();

        var response = await api.Client(teacher).PostAsJsonAsync("/api/question-bank", ItemRequest(text: ""));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task CreateItem_ZeroPoints_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();
        var request = ItemRequest();
        request.Points = 0;

        var response = await api.Client(teacher).PostAsJsonAsync("/api/question-bank", request);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task CreateItem_SingleChoiceWithTwoCorrectAnswers_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();
        var request = ItemRequest();
        request.Answers =
        [
            new QuestionBankAnswerRequest { Text = "Right", IsCorrect = true },
            new QuestionBankAnswerRequest { Text = "Also right", IsCorrect = true },
        ];

        var response = await api.Client(teacher).PostAsJsonAsync("/api/question-bank", request);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task CreateItem_TopicOfAnotherSubject_ReturnsBadRequest()
    {
        var subject = await CreateSubjectWithTopicsAsync(topicCount: 1);
        var teacher = await CreateTeacherAsync();

        var response = await api.Client(teacher).PostAsJsonAsync("/api/question-bank"
            , ItemRequest(TestApi.SeededSubjectId, subject.TopicIds[0]));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Update_NoAnswers_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();
        var id = await CreateItemAsync(teacher, ItemRequest());
        var item = await GetItemAsync(teacher, id);
        var request = UpdateRequest(item, text: "No answers?");
        request.Answers = [];

        var response = await api.Client(teacher).PutAsJsonAsync($"/api/question-bank/{id}", request);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.Equal(item.Text, (await GetItemAsync(teacher, id)).Text);
    }

    [Fact]
    public async Task List_PageSizeAboveMaximum_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();

        var response = await api.Client(teacher).GetAsync($"/api/question-bank?pageSize={PagingRequest.MaxPageSize + 1}");

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task ImportFromBank_NoItemIds_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();
        var quiz = await api.CreateQuizAsync(teacher, questionCount: 1, isPublic: false);

        var response = await ImportAsync(teacher, quiz.Id);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task GenerateFromMatrix_NoRules_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();

        var response = await GenerateAsync(teacher, MatrixRequest(TestApi.SeededSubjectId));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task GenerateFromMatrix_RuleCountZero_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();

        var response = await GenerateAsync(teacher
            , MatrixRequest(TestApi.SeededSubjectId, new ExamMatrixRuleRequest { TopicId = TestApi.SeededTopicId, Count = 0 }));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task GenerateFromMatrix_EmptyTitle_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();
        var request = MatrixRequest(TestApi.SeededSubjectId, new ExamMatrixRuleRequest { TopicId = TestApi.SeededTopicId, Count = 1 });
        request.Title = "";

        var response = await GenerateAsync(teacher, request);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    #endregion
}
