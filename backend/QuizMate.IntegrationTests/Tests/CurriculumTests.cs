using System.Net;
using System.Net.Http.Json;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Enums;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class CurriculumTests(QuizMateApiFactory api)
{
    [Theory]
    [InlineData(1, "G1")]
    [InlineData(2, "G1")]
    [InlineData(3, "HE")]
    public async Task StarterCurriculum_OffersSelectableSubjects(int curriculumId, string gradeCode)
    {
        var client = api.Client();
        var grades = await client.GetAsync<List<GradeResponse>>($"/api/curriculums/{curriculumId}/grades");
        var grade = Assert.Single(grades, item => item.Code == gradeCode);
        var subjects = await client.GetAsync<List<SubjectResponse>>($"/api/grades/{grade.Id}/subjects");
        Assert.Contains(subjects, item => item.Name.StartsWith("Mathematics", StringComparison.Ordinal));
    }

    [Theory]
    [InlineData("Toán", "Mathematics")]
    [InlineData("tiếng anh", "English")]
    public async Task ListSubjects_RecognizesVietnameseDisplayNames(string search, string expected)
    {
        var page = await api.Client().GetAsync<PagingResult<SubjectResponse>>(
            $"/api/subjects?curriculumId=1&search={Uri.EscapeDataString(search)}");
        Assert.Contains(page.Items, item => item.Name.StartsWith(expected, StringComparison.Ordinal));
    }

    #region Helpers

    private static string Unique(string prefix) => $"{prefix}-{Guid.NewGuid().ToString("N")[..12]}";

    private static Task<HttpResponseMessage> PostSubjectAsync(HttpClient client, string name) =>
        client.PostAsJsonAsync("/api/subjects", new CreateSubjectRequest
        {
            GradeId = TestApi.SeededGradeId,
            Name = name,
            Description = "Created by a test",
            ColorPreset = "blue",
        });

    private async Task<SubjectResponse> CreateSubjectAsync(TestUser admin, string? name = null)
    {
        var client = api.Client(admin);
        var response = await PostSubjectAsync(client, name ?? $"Subject {Guid.NewGuid():N}"[..20]);
        var subjectId = (await response.ShouldHaveStatus(HttpStatusCode.Created)).GetValue<int>();
        var url = $"/api/subjects/{subjectId}";
        Assert.Equal(url, response.Headers.Location?.AbsolutePath);
        return await client.GetAsync<SubjectResponse>(url);
    }

    private static Task<HttpResponseMessage> PostCurriculumAsync(HttpClient client, string code, string? countryCode = "zz") =>
        client.PostAsJsonAsync("/api/curriculums", new CreateCurriculumRequest
        {
            Code = code,
            Name = $"Curriculum {code}",
            CountryCode = countryCode,
            Description = "Created by a test",
        });

    private async Task<int> CreateCurriculumAsync(TestUser admin)
    {
        var response = await PostCurriculumAsync(api.Client(admin), Unique("it"));
        var id = await response.ShouldHaveStatus<int>(HttpStatusCode.Created);
        Assert.Equal($"/api/curriculums/{id}", response.Headers.Location?.AbsolutePath);
        return id;
    }

    private static Task<HttpResponseMessage> PostGradeAsync(HttpClient client
        , int curriculumId
        , string code
        , string name
        , EducationStage educationStage = EducationStage.UpperSecondary
        , int displayOrder = 0) =>
        client.PostAsJsonAsync("/api/grades", new CreateGradeRequest
        {
            CurriculumId = curriculumId,
            EducationStage = educationStage,
            Code = code,
            Name = name,
            DisplayOrder = displayOrder,
        });

    private async Task<int> CreateGradeAsync(TestUser admin
        , int curriculumId
        , EducationStage educationStage = EducationStage.UpperSecondary
        , int displayOrder = 0)
    {
        var response = await PostGradeAsync(api.Client(admin), curriculumId, Unique("g"), Unique("Grade"), educationStage, displayOrder);
        var id = await response.ShouldHaveStatus<int>(HttpStatusCode.Created);
        Assert.Equal($"/api/grades/{id}", response.Headers.Location?.AbsolutePath);
        return id;
    }

    private async Task<int> CreateSubjectInGradeAsync(TestUser admin, int gradeId, int displayOrder = 0)
    {
        var response = await api.Client(admin).PostAsJsonAsync("/api/subjects", new CreateSubjectRequest
        {
            GradeId = gradeId,
            Name = Unique("Subject"),
            ColorPreset = "green",
            DisplayOrder = displayOrder,
        });
        return await response.ShouldHaveStatus<int>(HttpStatusCode.Created);
    }

    private static Task<HttpResponseMessage> PostTopicAsync(HttpClient client
        , int subjectId
        , string name
        , int? parentTopicId = null
        , bool custom = false) =>
        client.PostAsJsonAsync(custom ? "/api/topics/custom" : "/api/topics", new CreateTopicRequest
        {
            SubjectId = subjectId,
            ParentTopicId = parentTopicId,
            Name = name,
            Description = "Created by a test",
        });

    private async Task<int> CreateOfficialTopicAsync(TestUser admin, int subjectId, int? parentTopicId = null)
    {
        var response = await PostTopicAsync(api.Client(admin), subjectId, Unique("Topic"), parentTopicId);
        var id = await response.ShouldHaveStatus<int>(HttpStatusCode.Created);
        Assert.Equal($"/api/topics/{id}", response.Headers.Location?.AbsolutePath);
        return id;
    }

    private async Task<int> CreateCustomTopicAsync(TestUser owner, int subjectId, int? parentTopicId = null, string? name = null)
    {
        var response = await PostTopicAsync(api.Client(owner), subjectId, name ?? Unique("Custom"), parentTopicId, custom: true);
        var id = await response.ShouldHaveStatus<int>(HttpStatusCode.Created);
        Assert.Equal($"/api/topics/{id}", response.Headers.Location?.AbsolutePath);
        return id;
    }

    private Task<TestUser> CreateTeacherAsync() => api.CreateUserAsync("teacher", PersonaType.Teacher);

    private static UpdateTopicRequest TopicUpdate(int subjectId, string name, int? parentTopicId = null) => new()
    {
        SubjectId = subjectId,
        ParentTopicId = parentTopicId,
        Name = name,
    };

    /// <summary>Replaces {grade}, {subject} and {topic} with the seeded ids; the routes are only probed for 401/403.</summary>
    private static string ResolveRoute(string route) => route
        .Replace("{curriculum}", TestApi.SeededCurriculumId.ToString())
        .Replace("{grade}", TestApi.SeededGradeId.ToString())
        .Replace("{subject}", TestApi.SeededSubjectId.ToString())
        .Replace("{topic}", TestApi.SeededTopicId.ToString());

    private static Task<HttpResponseMessage> SendAsync(HttpClient client, string method, string route)
    {
        var request = new HttpRequestMessage(new HttpMethod(method), ResolveRoute(route));
        if (method is "POST" or "PUT" or "PATCH")
        {
            request.Content = JsonContent.Create(new { });
        }
        return client.SendAsync(request);
    }

    #endregion

    #region Happy cases

    [Fact]
    public async Task GetCurriculums_Anonymous_ReturnsSeededCurriculums()
    {
        var body = await api.Client().GetJsonAsync("/api/curriculums");

        Assert.Contains("VN-MOET", body.ToJsonString());
    }

    [Fact]
    public async Task GetCurriculumById_Seeded_ReturnsCurriculum()
    {
        var body = await api.Client().GetAsync<CurriculumResponse>($"/api/curriculums/{TestApi.SeededCurriculumId}");

        Assert.Equal(TestApi.SeededCurriculumId, body.Id);
        Assert.Equal("VN-MOET", body.Code);
        Assert.True(body.IsActive);
    }

    [Fact]
    public async Task CreateCurriculum_Admin_NormalizesCodesAndIsReadableAnonymously()
    {
        var admin = await api.CreateAdminAsync();
        var code = Unique("it");

        var id = await (await PostCurriculumAsync(api.Client(admin), code, "zz")).ShouldHaveStatus<int>(HttpStatusCode.Created);

        var body = await api.Client().GetAsync<CurriculumResponse>($"/api/curriculums/{id}");
        Assert.Equal(code.ToUpperInvariant(), body.Code);
        Assert.Equal("ZZ", body.CountryCode);
        Assert.True(body.IsActive);
        Assert.Equal(0, body.GradeCount);
    }

    [Fact]
    public async Task GetGradesByCurriculum_WithAndWithoutStageFilter_ReturnsActiveGradesInOrder()
    {
        var admin = await api.CreateAdminAsync();
        var curriculumId = await CreateCurriculumAsync(admin);
        var upperId = await CreateGradeAsync(admin, curriculumId, EducationStage.UpperSecondary, displayOrder: 2);
        var primaryId = await CreateGradeAsync(admin, curriculumId, EducationStage.Primary, displayOrder: 1);
        var client = api.Client();

        var all = await client.GetAsync<List<GradeResponse>>($"/api/curriculums/{curriculumId}/grades");
        var primary = await client.GetAsync<List<GradeResponse>>($"/api/curriculums/{curriculumId}/grades?educationStage=Primary");

        Assert.Equal(new[] { primaryId, upperId }, all.Select(grade => grade.Id));
        var only = Assert.Single(primary);
        Assert.Equal(primaryId, only.Id);
        Assert.Equal("Primary", only.EducationStage);
        Assert.Equal(2, (await client.GetAsync<CurriculumResponse>($"/api/curriculums/{curriculumId}")).GradeCount);
    }

    [Fact]
    public async Task UpdateCurriculum_Admin_UpdatesFields()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var id = await CreateCurriculumAsync(admin);
        var newCode = Unique("up");

        var response = await client.PutAsJsonAsync($"/api/curriculums/{id}", new UpdateCurriculumRequest
        {
            Code = newCode,
            Name = "Renamed curriculum",
            CountryCode = "us",
            Description = "  Updated  ",
            DisplayOrder = 7,
        });

        Assert.Equal(id, await response.ShouldHaveStatus<int>(HttpStatusCode.OK));
        var body = await client.GetAsync<CurriculumResponse>($"/api/curriculums/{id}");
        Assert.Equal(newCode.ToUpperInvariant(), body.Code);
        Assert.Equal("Renamed curriculum", body.Name);
        Assert.Equal("US", body.CountryCode);
        Assert.Equal("Updated", body.Description);
        Assert.Equal(7, body.DisplayOrder);
    }

    [Fact]
    public async Task ToggleActiveCurriculum_Admin_HidesThenRestoresCurriculum()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var id = await CreateCurriculumAsync(admin);

        var off = await (await client.PostAsync($"/api/curriculums/{id}/toggle-active", null))
            .ShouldHaveStatus<ToggleActiveCurriculumItemResponse>(HttpStatusCode.OK);
        Assert.Equal(id, off.Id);
        Assert.False(off.IsActive);
        await client.GetJsonAsync($"/api/curriculums/{id}", HttpStatusCode.NotFound);
        Assert.DoesNotContain(await client.GetAsync<List<CurriculumResponse>>("/api/curriculums"), curriculum => curriculum.Id == id);

        var all = await client.GetAsync<List<CurriculumResponse>>("/api/curriculums?includeInactive=true");
        Assert.Contains(all, item => item.Id == id && !item.IsActive);
        var detail = $"/api/curriculums/{id}?includeInactive=true";
        Assert.False((await client.GetAsync<CurriculumResponse>(detail)).IsActive);
        using var guest = api.Client();
        await guest.GetJsonAsync(detail, HttpStatusCode.NotFound);
        Assert.DoesNotContain(await guest.GetAsync<List<CurriculumResponse>>("/api/curriculums?includeInactive=true"), item => item.Id == id);

        var on = await (await client.PostAsync($"/api/curriculums/{id}/toggle-active", null))
            .ShouldHaveStatus<ToggleActiveCurriculumItemResponse>(HttpStatusCode.OK);
        Assert.True(on.IsActive);
        await client.GetJsonAsync($"/api/curriculums/{id}");
    }

    [Fact]
    public async Task DeleteCurriculum_WithoutGrades_ReturnsNoContent()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var id = await CreateCurriculumAsync(admin);

        await (await client.DeleteAsync($"/api/curriculums/{id}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        await client.GetJsonAsync($"/api/curriculums/{id}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task CreateGrade_Admin_ReturnsGradeWithSlugAndCurriculumCode()
    {
        var admin = await api.CreateAdminAsync();
        var curriculumId = await CreateCurriculumAsync(admin);
        var code = Unique("g10");
        var name = $"Grade Ten {Guid.NewGuid():N}"[..20];

        var id = await (await PostGradeAsync(api.Client(admin), curriculumId, code, name, EducationStage.LowerSecondary))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);

        var body = await api.Client().GetAsync<GradeResponse>($"/api/grades/{id}");
        var curriculum = await api.Client().GetAsync<CurriculumResponse>($"/api/curriculums/{curriculumId}");
        Assert.Equal(curriculumId, body.CurriculumId);
        Assert.Equal(curriculum.Code, body.CurriculumCode);
        Assert.Equal("LowerSecondary", body.EducationStage);
        Assert.Equal(code.ToUpperInvariant(), body.Code);
        Assert.Equal(name, body.Name);
        Assert.Equal(name.ToLowerInvariant().Replace(" ", "-"), body.Slug);
        Assert.True(body.IsActive);
        Assert.Equal(0, body.SubjectCount);
    }

    [Fact]
    public async Task UpdateGrade_Admin_UpdatesFieldsAndSlug()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var curriculumId = await CreateCurriculumAsync(admin);
        var id = await CreateGradeAsync(admin, curriculumId);
        var newName = $"Renamed {Guid.NewGuid():N}"[..20];

        var response = await client.PutAsJsonAsync($"/api/grades/{id}", new UpdateGradeRequest
        {
            CurriculumId = curriculumId,
            EducationStage = EducationStage.HigherEd,
            Code = "renamed",
            Name = newName,
            DisplayOrder = 3,
        });

        Assert.Equal(id, await response.ShouldHaveStatus<int>(HttpStatusCode.OK));
        var body = await client.GetAsync<GradeResponse>($"/api/grades/{id}");
        Assert.Equal("RENAMED", body.Code);
        Assert.Equal(newName, body.Name);
        Assert.Equal(newName.ToLowerInvariant().Replace(" ", "-"), body.Slug);
        Assert.Equal("HigherEd", body.EducationStage);
        Assert.Equal(3, body.DisplayOrder);
    }

    [Fact]
    public async Task ToggleActiveGrade_Admin_HidesThenRestoresGrade()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var curriculumId = await CreateCurriculumAsync(admin);
        var id = await CreateGradeAsync(admin, curriculumId);

        var off = await (await client.PostAsync($"/api/grades/{id}/toggle-active", null))
            .ShouldHaveStatus<ToggleActiveCurriculumItemResponse>(HttpStatusCode.OK);
        Assert.Equal(id, off.Id);
        Assert.False(off.IsActive);
        await client.GetJsonAsync($"/api/grades/{id}", HttpStatusCode.NotFound);
        Assert.Empty(await client.GetAsync<List<GradeResponse>>($"/api/curriculums/{curriculumId}/grades"));

        var all = await client.GetAsync<List<GradeResponse>>($"/api/curriculums/{curriculumId}/grades?includeInactive=true");
        Assert.Contains(all, item => item.Id == id && !item.IsActive);
        var detail = $"/api/grades/{id}?includeInactive=true";
        Assert.False((await client.GetAsync<GradeResponse>(detail)).IsActive);
        using var guest = api.Client();
        await guest.GetJsonAsync(detail, HttpStatusCode.NotFound);
        Assert.DoesNotContain(await guest.GetAsync<List<GradeResponse>>($"/api/curriculums/{curriculumId}/grades?includeInactive=true"), item => item.Id == id);

        var on = await (await client.PostAsync($"/api/grades/{id}/toggle-active", null))
            .ShouldHaveStatus<ToggleActiveCurriculumItemResponse>(HttpStatusCode.OK);
        Assert.True(on.IsActive);
        await client.GetJsonAsync($"/api/grades/{id}");
    }

    [Fact]
    public async Task DeleteGrade_WithoutSubjects_ReturnsNoContent()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var curriculumId = await CreateCurriculumAsync(admin);
        var id = await CreateGradeAsync(admin, curriculumId);

        await (await client.DeleteAsync($"/api/grades/{id}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        await client.GetJsonAsync($"/api/grades/{id}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GetSubjectsByGrade_Seeded_IncludesSeededSubject()
    {
        var body = await api.Client().GetAsync<List<SubjectResponse>>($"/api/grades/{TestApi.SeededGradeId}/subjects");

        Assert.Contains(body, subject => subject.Id == TestApi.SeededSubjectId);
    }

    [Fact]
    public async Task GetSubjectsByGrade_OwnGrade_ReturnsActiveSubjectsInDisplayOrder()
    {
        var admin = await api.CreateAdminAsync();
        var curriculumId = await CreateCurriculumAsync(admin);
        var gradeId = await CreateGradeAsync(admin, curriculumId);
        var second = await CreateSubjectInGradeAsync(admin, gradeId, displayOrder: 2);
        var first = await CreateSubjectInGradeAsync(admin, gradeId, displayOrder: 1);
        var hidden = await CreateSubjectInGradeAsync(admin, gradeId, displayOrder: 0);
        await (await api.Client(admin).PostAsync($"/api/subjects/{hidden}/toggle-active", null))
            .ShouldHaveStatus(HttpStatusCode.OK);

        var body = await api.Client().GetAsync<List<SubjectResponse>>($"/api/grades/{gradeId}/subjects");

        Assert.Equal(new[] { first, second }, body.Select(subject => subject.Id));
        Assert.All(body, subject => Assert.Equal(curriculumId, subject.CurriculumId));
        Assert.Equal(2, (await api.Client().GetAsync<GradeResponse>($"/api/grades/{gradeId}")).SubjectCount);
    }

    [Fact]
    public async Task DiscoverSubjects_PrefersGradeThenFeaturedAndRefreshesAfterWrites()
    {
        var admin = await api.CreateAdminAsync();
        var curriculumId = await CreateCurriculumAsync(admin);
        var grade = await CreateGradeAsync(admin, curriculumId);
        var other = await CreateGradeAsync(admin, curriculumId);
        var first = await CreateSubjectInGradeAsync(admin, other);
        var second = await CreateSubjectInGradeAsync(admin, other);
        var url = $"/api/subjects?discover=true&curriculumId={curriculumId}&gradeId={grade}&pageSize=6";
        async Task<int[]> ReadAsync() =>
            (await api.Client().GetAsync<PagingResult<SubjectResponse>>(url)).Items.Select(subject => subject.Id).ToArray();

        Assert.Equal(new[] { first, second }, await ReadAsync());
        await (await api.Client(admin).PostAsync($"/api/subjects/{second}/toggle-featured", null))
            .ShouldHaveStatus(HttpStatusCode.OK);
        Assert.Equal(new[] { second }, await ReadAsync());
        var preferred = await CreateSubjectInGradeAsync(admin, grade);
        Assert.Equal(new[] { preferred }, await ReadAsync());
    }

    [Fact]
    public async Task GetSubjects_ByGrade_IncludesSeededSubject()
    {
        var body = await api.Client().GetAsync<PagingResult<SubjectResponse>>(
            $"/api/subjects?gradeId={TestApi.SeededGradeId}&pageSize=100");

        Assert.Contains(body.Items, subject => subject.Id == TestApi.SeededSubjectId);
    }

    [Fact]
    public async Task GetSubjectBySlug_SeededSubject_ReturnsSubject()
    {
        var body = await api.Client().GetAsync<SubjectResponse>($"/api/subjects/by-slug/{TestApi.SeededSubjectSlug}");

        Assert.Equal(TestApi.SeededSubjectId, body.Id);
        Assert.Equal(TestApi.SeededGradeId, body.GradeId);
        Assert.Equal(TestApi.SeededCurriculumId, body.CurriculumId);
    }

    [Fact]
    public async Task CreateUpdateDelete_Admin_Succeeds()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var subject = await CreateSubjectAsync(admin);
        var newName = $"Renamed {Guid.NewGuid():N}"[..20];

        var update = await client.PutAsJsonAsync($"/api/subjects/{subject.Id}", new UpdateSubjectRequest
        {
            GradeId = TestApi.SeededGradeId,
            Name = newName,
            ColorPreset = "red",
        });
        await update.ShouldHaveStatus(HttpStatusCode.OK);
        Assert.Equal(newName, (await client.GetAsync<SubjectResponse>($"/api/subjects/{subject.Id}")).Name);

        await (await client.DeleteAsync($"/api/subjects/{subject.Id}")).ShouldHaveStatus(HttpStatusCode.NoContent);
        await client.GetJsonAsync($"/api/subjects/{subject.Id}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ReorderSubjects_Admin_UpdatesDisplayOrders()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var first = await CreateSubjectAsync(admin);
        var second = await CreateSubjectAsync(admin);

        var response = await client.PatchAsJsonAsync("/api/subjects/display-order", new ReorderSubjectsRequest
        {
            Items =
            [
                new ReorderSubjectsRequest.SubjectOrderItem { SubjectId = first.Id, DisplayOrder = 40 },
                new ReorderSubjectsRequest.SubjectOrderItem { SubjectId = second.Id, DisplayOrder = 30 },
            ],
        });

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        Assert.Equal(40, (await client.GetAsync<SubjectResponse>($"/api/subjects/{first.Id}")).DisplayOrder);
        Assert.Equal(30, (await client.GetAsync<SubjectResponse>($"/api/subjects/{second.Id}")).DisplayOrder);
    }

    [Fact]
    public async Task ReorderSubjects_EmptyItems_ReturnsNoContent()
    {
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).PatchAsJsonAsync("/api/subjects/display-order", new ReorderSubjectsRequest());

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task ToggleFeatured_Admin_FlipsFeaturedFlag()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var subject = await CreateSubjectAsync(admin);
        Assert.False(subject.IsFeatured);

        var id = await (await client.PostAsync($"/api/subjects/{subject.Id}/toggle-featured", null))
            .ShouldHaveStatus<int>(HttpStatusCode.OK);
        Assert.Equal(subject.Id, id);
        Assert.True((await client.GetAsync<SubjectResponse>($"/api/subjects/{subject.Id}")).IsFeatured);

        await (await client.PostAsync($"/api/subjects/{subject.Id}/toggle-featured", null)).ShouldHaveStatus(HttpStatusCode.OK);
        Assert.False((await client.GetAsync<SubjectResponse>($"/api/subjects/{subject.Id}")).IsFeatured);
    }

    [Fact]
    public async Task TopicCache_SeparatesCallersAndRefreshesAfterCustomWrites()
    {
        var subject = await CreateSubjectAsync(await api.CreateAdminAsync());
        var teacher = await CreateTeacherAsync();
        var other = await CreateTeacherAsync();
        var url = $"/api/subjects/{subject.Id}/topics";
        Assert.Empty(await api.Client(teacher).GetAsync<List<TopicResponse>>(url));
        var id = await CreateCustomTopicAsync(teacher, subject.Id);
        Assert.Equal(id, Assert.Single(await api.Client(teacher).GetAsync<List<TopicResponse>>(url)).Id);
        Assert.Empty(await api.Client(other).GetAsync<List<TopicResponse>>(url));
        Assert.Empty(await api.Client().GetAsync<List<TopicResponse>>(url));
    }

    [Fact]
    public async Task GetTopics_SeededSubject_ReturnsOfficialTopic()
    {
        var body = await api.Client().GetAsync<List<TopicResponse>>($"/api/subjects/{TestApi.SeededSubjectId}/topics");

        Assert.Contains(body, topic => topic.Id == TestApi.SeededTopicId);
    }

    [Fact]
    public async Task GetTopicById_SeededTopic_ReturnsOfficialTopicAnonymously()
    {
        var body = await api.Client().GetAsync<TopicResponse>($"/api/topics/{TestApi.SeededTopicId}");

        Assert.Equal(TestApi.SeededTopicId, body.Id);
        Assert.Equal(TestApi.SeededSubjectId, body.SubjectId);
        Assert.True(body.IsOfficial);
        Assert.Null(body.OwnerId);
    }

    [Fact]
    public async Task CreateOfficialTopic_WithParent_ReturnsTopicWithParentName()
    {
        var admin = await api.CreateAdminAsync();
        var subject = await CreateSubjectAsync(admin);
        var parentId = await CreateOfficialTopicAsync(admin, subject.Id);

        var childId = await CreateOfficialTopicAsync(admin, subject.Id, parentId);

        var parent = await api.Client().GetAsync<TopicResponse>($"/api/topics/{parentId}");
        var child = await api.Client().GetAsync<TopicResponse>($"/api/topics/{childId}");
        Assert.True(child.IsOfficial);
        Assert.Null(child.OwnerId);
        Assert.Equal(subject.Id, child.SubjectId);
        Assert.Equal(parentId, child.ParentTopicId);
        Assert.Equal(parent.Name, child.ParentTopicName);
        Assert.Equal(child.Name.ToLowerInvariant(), child.Slug);
    }

    [Fact]
    public async Task UpdateOfficialTopic_Admin_UpdatesNameAndSlug()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var subject = await CreateSubjectAsync(admin);
        var id = await CreateOfficialTopicAsync(admin, subject.Id);
        var newName = Unique("Renamed");

        var response = await client.PutAsJsonAsync($"/api/topics/{id}", TopicUpdate(subject.Id, newName));

        Assert.Equal(id, await response.ShouldHaveStatus<int>(HttpStatusCode.OK));
        var body = await client.GetAsync<TopicResponse>($"/api/topics/{id}");
        Assert.Equal(newName, body.Name);
        Assert.Equal(newName.ToLowerInvariant(), body.Slug);
    }

    [Fact]
    public async Task ToggleActiveTopic_Admin_HidesThenRestoresTopic()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var subject = await CreateSubjectAsync(admin);
        var id = await CreateOfficialTopicAsync(admin, subject.Id);

        var off = await (await client.PostAsync($"/api/topics/{id}/toggle-active", null))
            .ShouldHaveStatus<ToggleActiveCurriculumItemResponse>(HttpStatusCode.OK);
        Assert.Equal(id, off.Id);
        Assert.False(off.IsActive);
        await client.GetJsonAsync($"/api/topics/{id}", HttpStatusCode.NotFound);
        Assert.DoesNotContain(await client.GetAsync<List<TopicResponse>>($"/api/subjects/{subject.Id}/topics"), topic => topic.Id == id);

        var on = await (await client.PostAsync($"/api/topics/{id}/toggle-active", null))
            .ShouldHaveStatus<ToggleActiveCurriculumItemResponse>(HttpStatusCode.OK);
        Assert.True(on.IsActive);
        await client.GetJsonAsync($"/api/topics/{id}");
    }

    [Fact]
    public async Task DeleteOfficialTopic_Admin_ReturnsNoContent()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var subject = await CreateSubjectAsync(admin);
        var id = await CreateOfficialTopicAsync(admin, subject.Id);

        await (await client.DeleteAsync($"/api/topics/{id}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        await client.GetJsonAsync($"/api/topics/{id}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task CreateCustomTopic_Teacher_IsVisibleOnlyToOwnerAndAdmin()
    {
        var admin = await api.CreateAdminAsync();
        var subject = await CreateSubjectAsync(admin);
        var teacher = await CreateTeacherAsync();
        var otherTeacher = await CreateTeacherAsync();

        var id = await CreateCustomTopicAsync(teacher, subject.Id);

        var body = await api.Client(teacher).GetAsync<TopicResponse>($"/api/topics/{id}");
        Assert.False(body.IsOfficial);
        Assert.Equal(teacher.Id, body.OwnerId);
        Assert.Equal(subject.Id, body.SubjectId);
        await api.Client(admin).GetJsonAsync($"/api/topics/{id}");
        await api.Client().GetJsonAsync($"/api/topics/{id}", HttpStatusCode.NotFound);
        await api.Client(otherTeacher).GetJsonAsync($"/api/topics/{id}", HttpStatusCode.NotFound);
        Assert.Contains(await api.Client(teacher).GetAsync<List<TopicResponse>>($"/api/subjects/{subject.Id}/topics"), topic => topic.Id == id);
        Assert.DoesNotContain(await api.Client().GetAsync<List<TopicResponse>>($"/api/subjects/{subject.Id}/topics"), topic => topic.Id == id);
        Assert.Equal(0, (await api.Client().GetAsync<SubjectResponse>($"/api/subjects/{subject.Id}")).TopicCount);
    }

    [Fact]
    public async Task CreateCustomTopic_UnderOfficialTopic_Succeeds()
    {
        var admin = await api.CreateAdminAsync();
        var subject = await CreateSubjectAsync(admin);
        var officialId = await CreateOfficialTopicAsync(admin, subject.Id);
        var teacher = await CreateTeacherAsync();

        var id = await CreateCustomTopicAsync(teacher, subject.Id, officialId);

        Assert.Equal(officialId, (await api.Client(teacher).GetAsync<TopicResponse>($"/api/topics/{id}")).ParentTopicId);
    }

    [Fact]
    public async Task CreateCustomTopic_SameNameForDifferentOwners_BothSucceed()
    {
        var teacher = await CreateTeacherAsync();
        var otherTeacher = await CreateTeacherAsync();
        var name = Unique("Shared");

        var first = await CreateCustomTopicAsync(teacher, TestApi.SeededSubjectId, name: name);
        var second = await CreateCustomTopicAsync(otherTeacher, TestApi.SeededSubjectId, name: name);

        Assert.NotEqual(first, second);
    }

    [Fact]
    public async Task UpdateCustomTopic_Owner_UpdatesName()
    {
        var teacher = await CreateTeacherAsync();
        var client = api.Client(teacher);
        var id = await CreateCustomTopicAsync(teacher, TestApi.SeededSubjectId);
        var newName = Unique("Renamed");

        var response = await client.PutAsJsonAsync($"/api/topics/custom/{id}", TopicUpdate(TestApi.SeededSubjectId, newName));

        Assert.Equal(id, await response.ShouldHaveStatus<int>(HttpStatusCode.OK));
        var body = await client.GetAsync<TopicResponse>($"/api/topics/{id}");
        Assert.Equal(newName, body.Name);
        Assert.Equal(teacher.Id, body.OwnerId);
    }

    [Fact]
    public async Task UpdateCustomTopic_AdminOnOthersTopic_KeepsOwner()
    {
        var admin = await api.CreateAdminAsync();
        var teacher = await CreateTeacherAsync();
        var id = await CreateCustomTopicAsync(teacher, TestApi.SeededSubjectId);
        var newName = Unique("ByAdmin");

        var response = await api.Client(admin).PutAsJsonAsync($"/api/topics/custom/{id}", TopicUpdate(TestApi.SeededSubjectId, newName));

        await response.ShouldHaveStatus(HttpStatusCode.OK);
        var body = await api.Client(teacher).GetAsync<TopicResponse>($"/api/topics/{id}");
        Assert.Equal(newName, body.Name);
        Assert.Equal(teacher.Id, body.OwnerId);
    }

    [Fact]
    public async Task DeleteCustomTopic_Owner_ReturnsNoContent()
    {
        var teacher = await CreateTeacherAsync();
        var client = api.Client(teacher);
        var id = await CreateCustomTopicAsync(teacher, TestApi.SeededSubjectId);

        await (await client.DeleteAsync($"/api/topics/custom/{id}")).ShouldHaveStatus(HttpStatusCode.NoContent);

        await client.GetJsonAsync($"/api/topics/{id}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task CreateOfficialTopic_VietnameseName_KeepsBaseLettersInSlug()
    {
        var admin = await api.CreateAdminAsync();
        var subject = await CreateSubjectAsync(admin);
        var suffix = Guid.NewGuid().ToString("N")[..8];

        var id = await (await PostTopicAsync(api.Client(admin), subject.Id, $"Lớp 10 Đại số {suffix}"))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);
        // A name made only of accented letters used to leave an empty slug and a 400.
        var accentedOnlyId = await (await PostTopicAsync(api.Client(admin), subject.Id, "Đường thẳng"))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);

        Assert.Equal($"lop-10-dai-so-{suffix}", (await api.Client().GetAsync<TopicResponse>($"/api/topics/{id}")).Slug);
        Assert.Equal("duong-thang", (await api.Client().GetAsync<TopicResponse>($"/api/topics/{accentedOnlyId}")).Slug);
    }

    [Fact]
    public async Task CreateOfficialTopic_NamesDifferingOnlyInAccents_ReturnsConflict()
    {
        var admin = await api.CreateAdminAsync();
        var subject = await CreateSubjectAsync(admin);
        await (await PostTopicAsync(api.Client(admin), subject.Id, "Hàm số")).ShouldHaveStatus(HttpStatusCode.Created);

        // "Hàm số" and "Hâm sơ" both give "ham-so"; before the fix "Lớp" and "Lập" both gave "lp".
        await (await PostTopicAsync(api.Client(admin), subject.Id, "Hâm sơ")).ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task UpdateOfficialTopic_ChildlessTopic_MovesToAnotherSubject()
    {
        var admin = await api.CreateAdminAsync();
        var subject = await CreateSubjectAsync(admin);
        var otherSubject = await CreateSubjectAsync(admin);
        var id = await CreateOfficialTopicAsync(admin, subject.Id);

        await (await api.Client(admin).PutAsJsonAsync($"/api/topics/{id}", TopicUpdate(otherSubject.Id, Unique("Moved"))))
            .ShouldHaveStatus(HttpStatusCode.OK);

        Assert.Equal(otherSubject.Id, (await api.Client().GetAsync<TopicResponse>($"/api/topics/{id}")).SubjectId);
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task UpdateOfficialTopic_ParentIsItsOwnDescendant_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();
        var subject = await CreateSubjectAsync(admin);
        var grandparentId = await CreateOfficialTopicAsync(admin, subject.Id);
        var parentId = await CreateOfficialTopicAsync(admin, subject.Id, grandparentId);
        var childId = await CreateOfficialTopicAsync(admin, subject.Id, parentId);
        var client = api.Client(admin);

        await (await client.PutAsJsonAsync($"/api/topics/{grandparentId}", TopicUpdate(subject.Id, Unique("Loop"), childId)))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);
        await (await client.PutAsJsonAsync($"/api/topics/{parentId}", TopicUpdate(subject.Id, Unique("Loop"), childId)))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);

        Assert.Null((await client.GetAsync<TopicResponse>($"/api/topics/{grandparentId}")).ParentTopicId);
    }

    [Fact]
    public async Task UpdateCustomTopic_ParentIsItsOwnChild_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();
        var parentId = await CreateCustomTopicAsync(teacher, TestApi.SeededSubjectId);
        var childId = await CreateCustomTopicAsync(teacher, TestApi.SeededSubjectId, parentId);

        await (await api.Client(teacher).PutAsJsonAsync($"/api/topics/custom/{parentId}",
                TopicUpdate(TestApi.SeededSubjectId, Unique("Loop"), childId)))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task UpdateOfficialTopic_WithChildrenToAnotherSubject_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();
        var subject = await CreateSubjectAsync(admin);
        var otherSubject = await CreateSubjectAsync(admin);
        var parentId = await CreateOfficialTopicAsync(admin, subject.Id);
        await CreateOfficialTopicAsync(admin, subject.Id, parentId);

        await (await api.Client(admin).PutAsJsonAsync($"/api/topics/{parentId}", TopicUpdate(otherSubject.Id, Unique("Moved"))))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);

        Assert.Equal(subject.Id, (await api.Client().GetAsync<TopicResponse>($"/api/topics/{parentId}")).SubjectId);
    }

    [Fact]
    public async Task Create_NameWithTakenSlugInGrade_ReturnsConflict()
    {
        var admin = await api.CreateAdminAsync();
        var existing = await CreateSubjectAsync(admin);

        var response = await PostSubjectAsync(api.Client(admin), existing.Name.ToUpperInvariant());

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Delete_SubjectWithTopics_ReturnsConflict()
    {
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).DeleteAsync($"/api/subjects/{TestApi.SeededSubjectId}");

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task GetSubjectBySlug_Unknown_ReturnsNotFound()
    {
        await api.Client().GetJsonAsync("/api/subjects/by-slug/does-not-exist", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task CreateSubject_Anonymous_ReturnsUnauthorized()
    {
        var response = await PostSubjectAsync(api.Client(), "Anonymous subject");

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task CreateSubject_RegularUser_ReturnsForbidden()
    {
        var user = await api.CreateUserAsync();

        var response = await PostSubjectAsync(api.Client(user), "Forbidden subject");

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    public static TheoryData<string, string> AdminOnlyRoutes => new()
    {
        { "PUT", "/api/curriculums/{curriculum}" },
        { "DELETE", "/api/curriculums/{curriculum}" },
        { "POST", "/api/curriculums/{curriculum}/toggle-active" },
        { "POST", "/api/grades" },
        { "PUT", "/api/grades/{grade}" },
        { "DELETE", "/api/grades/{grade}" },
        { "POST", "/api/grades/{grade}/toggle-active" },
        { "PATCH", "/api/subjects/display-order" },
        { "POST", "/api/subjects/{subject}/toggle-featured" },
        { "POST", "/api/topics" },
        { "PUT", "/api/topics/{topic}" },
        { "DELETE", "/api/topics/{topic}" },
        { "POST", "/api/topics/{topic}/toggle-active" },
    };

    public static TheoryData<string, string> CustomTopicRoutes => new()
    {
        { "POST", "/api/topics/custom" },
        { "PUT", "/api/topics/custom/{topic}" },
        { "DELETE", "/api/topics/custom/{topic}" },
    };

    [Theory]
    [MemberData(nameof(AdminOnlyRoutes))]
    [MemberData(nameof(CustomTopicRoutes))]
    public async Task ManageCurriculum_Anonymous_ReturnsUnauthorized(string method, string route)
    {
        var response = await SendAsync(api.Client(), method, route);

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Theory]
    [MemberData(nameof(AdminOnlyRoutes))]
    [MemberData(nameof(CustomTopicRoutes))]
    public async Task ManageCurriculum_Student_ReturnsForbidden(string method, string route)
    {
        var student = await api.CreateUserAsync("student");

        var response = await SendAsync(api.Client(student), method, route);

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Theory]
    [MemberData(nameof(AdminOnlyRoutes))]
    public async Task ManageOfficialCurriculum_Teacher_ReturnsForbidden(string method, string route)
    {
        var teacher = await CreateTeacherAsync();

        var response = await SendAsync(api.Client(teacher), method, route);

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetCurriculumById_Unknown_ReturnsNotFound()
    {
        await api.Client().GetJsonAsync($"/api/curriculums/{int.MaxValue}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task CreateCurriculum_CodeTakenIgnoringCase_ReturnsConflict()
    {
        var admin = await api.CreateAdminAsync();

        var response = await PostCurriculumAsync(api.Client(admin), "vn-moet");

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task UpdateCurriculum_CodeTakenByAnother_ReturnsConflict()
    {
        var admin = await api.CreateAdminAsync();
        var id = await CreateCurriculumAsync(admin);

        var response = await api.Client(admin).PutAsJsonAsync($"/api/curriculums/{id}", new UpdateCurriculumRequest
        {
            Code = "VN-MOET",
            Name = "Duplicate code",
        });

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task UpdateCurriculum_Unknown_ReturnsNotFound()
    {
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).PutAsJsonAsync($"/api/curriculums/{int.MaxValue}", new UpdateCurriculumRequest
        {
            Code = Unique("nf"),
            Name = "Missing",
        });

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ToggleActiveCurriculum_Unknown_ReturnsNotFound()
    {
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).PostAsync($"/api/curriculums/{int.MaxValue}/toggle-active", null);

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task DeleteCurriculum_Unknown_ReturnsNotFound()
    {
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).DeleteAsync($"/api/curriculums/{int.MaxValue}");

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task DeleteCurriculum_WithGrades_ReturnsConflict()
    {
        var admin = await api.CreateAdminAsync();
        var id = await CreateCurriculumAsync(admin);
        await CreateGradeAsync(admin, id);

        var response = await api.Client(admin).DeleteAsync($"/api/curriculums/{id}");

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
        await api.Client().GetJsonAsync($"/api/curriculums/{id}");
    }

    [Fact]
    public async Task GetGradeById_Unknown_ReturnsNotFound()
    {
        await api.Client().GetJsonAsync($"/api/grades/{int.MaxValue}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task CreateGrade_UnknownCurriculum_ReturnsNotFound()
    {
        var admin = await api.CreateAdminAsync();

        var response = await PostGradeAsync(api.Client(admin), int.MaxValue, Unique("g"), Unique("Grade"));

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task CreateGrade_CodeTakenInCurriculum_ReturnsConflict()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var curriculumId = await CreateCurriculumAsync(admin);
        var code = Unique("g");
        await (await PostGradeAsync(client, curriculumId, code, Unique("Grade"))).ShouldHaveStatus(HttpStatusCode.Created);

        var response = await PostGradeAsync(client, curriculumId, code.ToLowerInvariant(), Unique("Grade"));

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task CreateGrade_NameWithTakenSlugInCurriculum_ReturnsConflict()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var curriculumId = await CreateCurriculumAsync(admin);
        var name = Unique("Grade");
        await (await PostGradeAsync(client, curriculumId, Unique("g"), name)).ShouldHaveStatus(HttpStatusCode.Created);

        var response = await PostGradeAsync(client, curriculumId, Unique("g"), name.ToUpperInvariant());

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task UpdateGrade_Unknown_ReturnsNotFound()
    {
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).PutAsJsonAsync($"/api/grades/{int.MaxValue}", new UpdateGradeRequest
        {
            CurriculumId = TestApi.SeededCurriculumId,
            EducationStage = EducationStage.Primary,
            Code = Unique("g"),
            Name = Unique("Grade"),
        });

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ToggleActiveGrade_Unknown_ReturnsNotFound()
    {
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).PostAsync($"/api/grades/{int.MaxValue}/toggle-active", null);

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task DeleteGrade_WithSubjects_ReturnsConflict()
    {
        var admin = await api.CreateAdminAsync();
        var curriculumId = await CreateCurriculumAsync(admin);
        var gradeId = await CreateGradeAsync(admin, curriculumId);
        await CreateSubjectInGradeAsync(admin, gradeId);

        var response = await api.Client(admin).DeleteAsync($"/api/grades/{gradeId}");

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
        await api.Client().GetJsonAsync($"/api/grades/{gradeId}");
    }

    [Fact]
    public async Task ReorderSubjects_UnknownSubject_ReturnsNotFoundAndChangesNothing()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var subject = await CreateSubjectAsync(admin);

        var response = await client.PatchAsJsonAsync("/api/subjects/display-order", new ReorderSubjectsRequest
        {
            Items =
            [
                new ReorderSubjectsRequest.SubjectOrderItem { SubjectId = subject.Id, DisplayOrder = 99 },
                new ReorderSubjectsRequest.SubjectOrderItem { SubjectId = int.MaxValue, DisplayOrder = 1 },
            ],
        });

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
        Assert.Equal(subject.DisplayOrder, (await client.GetAsync<SubjectResponse>($"/api/subjects/{subject.Id}")).DisplayOrder);
    }

    [Fact]
    public async Task ToggleFeatured_UnknownSubject_ReturnsNotFound()
    {
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).PostAsync($"/api/subjects/{int.MaxValue}/toggle-featured", null);

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GetTopicById_Unknown_ReturnsNotFound()
    {
        await api.Client().GetJsonAsync($"/api/topics/{int.MaxValue}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task CreateOfficialTopic_UnknownSubject_ReturnsNotFound()
    {
        var admin = await api.CreateAdminAsync();

        var response = await PostTopicAsync(api.Client(admin), int.MaxValue, Unique("Topic"));

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task CreateOfficialTopic_UnknownParent_ReturnsNotFound()
    {
        var admin = await api.CreateAdminAsync();
        var subject = await CreateSubjectAsync(admin);

        var response = await PostTopicAsync(api.Client(admin), subject.Id, Unique("Topic"), int.MaxValue);

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task CreateOfficialTopic_NameWithTakenSlugInSubject_ReturnsConflict()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var subject = await CreateSubjectAsync(admin);
        var name = Unique("Topic");
        await (await PostTopicAsync(client, subject.Id, name)).ShouldHaveStatus(HttpStatusCode.Created);

        var response = await PostTopicAsync(client, subject.Id, name.ToUpperInvariant());

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task UpdateOfficialTopic_Unknown_ReturnsNotFound()
    {
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).PutAsJsonAsync($"/api/topics/{int.MaxValue}", TopicUpdate(TestApi.SeededSubjectId, Unique("Topic")));

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task UpdateOfficialTopic_CustomTopic_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();
        var teacher = await CreateTeacherAsync();
        var id = await CreateCustomTopicAsync(teacher, TestApi.SeededSubjectId);

        var response = await api.Client(admin).PutAsJsonAsync($"/api/topics/{id}", TopicUpdate(TestApi.SeededSubjectId, Unique("Topic")));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task DeleteOfficialTopic_CustomTopic_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();
        var teacher = await CreateTeacherAsync();
        var id = await CreateCustomTopicAsync(teacher, TestApi.SeededSubjectId);

        var response = await api.Client(admin).DeleteAsync($"/api/topics/{id}");

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        await api.Client(teacher).GetJsonAsync($"/api/topics/{id}");
    }

    [Fact]
    public async Task DeleteOfficialTopic_WithChildTopics_ReturnsConflict()
    {
        var admin = await api.CreateAdminAsync();
        var subject = await CreateSubjectAsync(admin);
        var parentId = await CreateOfficialTopicAsync(admin, subject.Id);
        await CreateOfficialTopicAsync(admin, subject.Id, parentId);

        var response = await api.Client(admin).DeleteAsync($"/api/topics/{parentId}");

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task ToggleActiveTopic_Unknown_ReturnsNotFound()
    {
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).PostAsync($"/api/topics/{int.MaxValue}/toggle-active", null);

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task CreateCustomTopic_NameTakenBySameOwnerInSubject_ReturnsConflict()
    {
        var teacher = await CreateTeacherAsync();
        var name = Unique("Custom");
        await CreateCustomTopicAsync(teacher, TestApi.SeededSubjectId, name: name);

        var response = await PostTopicAsync(api.Client(teacher), TestApi.SeededSubjectId, name, custom: true);

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task CreateCustomTopic_UnknownSubject_ReturnsNotFound()
    {
        var teacher = await CreateTeacherAsync();

        var response = await PostTopicAsync(api.Client(teacher), int.MaxValue, Unique("Custom"), custom: true);

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task CreateCustomTopic_UnderAnotherOwnersCustomTopic_ReturnsForbidden()
    {
        var owner = await CreateTeacherAsync();
        var otherTeacher = await CreateTeacherAsync();
        var parentId = await CreateCustomTopicAsync(owner, TestApi.SeededSubjectId);

        var response = await PostTopicAsync(api.Client(otherTeacher), TestApi.SeededSubjectId, Unique("Custom"), parentId, custom: true);

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task UpdateCustomTopic_OtherTeacher_ReturnsNotFound()
    {
        var owner = await CreateTeacherAsync();
        var otherTeacher = await CreateTeacherAsync();
        var id = await CreateCustomTopicAsync(owner, TestApi.SeededSubjectId);

        var response = await api.Client(otherTeacher).PutAsJsonAsync($"/api/topics/custom/{id}", TopicUpdate(TestApi.SeededSubjectId, Unique("Stolen")));

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task DeleteCustomTopic_OtherTeacher_ReturnsNotFound()
    {
        var owner = await CreateTeacherAsync();
        var otherTeacher = await CreateTeacherAsync();
        var id = await CreateCustomTopicAsync(owner, TestApi.SeededSubjectId);

        var response = await api.Client(otherTeacher).DeleteAsync($"/api/topics/custom/{id}");

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
        await api.Client(owner).GetJsonAsync($"/api/topics/{id}");
    }

    [Fact]
    public async Task UpdateCustomTopic_OfficialTopic_ReturnsNotFound()
    {
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).PutAsJsonAsync($"/api/topics/custom/{TestApi.SeededTopicId}", TopicUpdate(TestApi.SeededSubjectId, Unique("Official")));

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task DeleteCustomTopic_OfficialTopic_ReturnsNotFound()
    {
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).DeleteAsync($"/api/topics/custom/{TestApi.SeededTopicId}");

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
        await api.Client().GetJsonAsync($"/api/topics/{TestApi.SeededTopicId}");
    }

    [Fact]
    public async Task DeleteCustomTopic_WithChildTopics_ReturnsConflict()
    {
        var teacher = await CreateTeacherAsync();
        var parentId = await CreateCustomTopicAsync(teacher, TestApi.SeededSubjectId);
        await CreateCustomTopicAsync(teacher, TestApi.SeededSubjectId, parentId);

        var response = await api.Client(teacher).DeleteAsync($"/api/topics/custom/{parentId}");

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    #endregion

    #region Validation cases

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public async Task CreateSubject_BlankName_ReturnsBadRequest(string name)
    {
        var admin = await api.CreateAdminAsync();

        var response = await PostSubjectAsync(api.Client(admin), name);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task CreateSubject_UnknownGrade_ReturnsNotFound()
    {
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).PostAsJsonAsync("/api/subjects", new CreateSubjectRequest
        {
            GradeId = int.MaxValue,
            Name = "Orphan subject",
        });

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public async Task CreateCurriculum_BlankCode_ReturnsBadRequest(string code)
    {
        var admin = await api.CreateAdminAsync();

        var response = await PostCurriculumAsync(api.Client(admin), code);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Theory]
    [InlineData("V")]
    [InlineData("VNM")]
    public async Task CreateCurriculum_CountryCodeNotTwoLetters_ReturnsBadRequest(string countryCode)
    {
        var admin = await api.CreateAdminAsync();

        var response = await PostCurriculumAsync(api.Client(admin), Unique("cc"), countryCode);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task UpdateCurriculum_BlankName_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();
        var id = await CreateCurriculumAsync(admin);

        var response = await api.Client(admin).PutAsJsonAsync($"/api/curriculums/{id}", new UpdateCurriculumRequest
        {
            Code = Unique("bn"),
            Name = "   ",
        });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task UpdateCurriculum_NegativeDisplayOrder_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();
        var id = await CreateCurriculumAsync(admin);

        var response = await api.Client(admin).PutAsJsonAsync($"/api/curriculums/{id}", new UpdateCurriculumRequest
        {
            Code = Unique("do"),
            Name = "Negative order",
            DisplayOrder = -1,
        });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public async Task CreateGrade_BlankCode_ReturnsBadRequest(string code)
    {
        var admin = await api.CreateAdminAsync();

        var response = await PostGradeAsync(api.Client(admin), TestApi.SeededCurriculumId, code, Unique("Grade"));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task CreateGrade_NameWithoutLettersOrDigits_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();

        var response = await PostGradeAsync(api.Client(admin), TestApi.SeededCurriculumId, Unique("g"), "!!!");

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task CreateGrade_ZeroCurriculumId_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();

        var response = await PostGradeAsync(api.Client(admin), 0, Unique("g"), Unique("Grade"));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task CreateGrade_UndefinedEducationStage_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).PostAsJsonAsync("/api/grades", new
        {
            curriculumId = TestApi.SeededCurriculumId,
            educationStage = 99,
            code = Unique("g"),
            name = Unique("Grade"),
        });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task UpdateGrade_BlankName_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();
        var curriculumId = await CreateCurriculumAsync(admin);
        var id = await CreateGradeAsync(admin, curriculumId);

        var response = await api.Client(admin).PutAsJsonAsync($"/api/grades/{id}", new UpdateGradeRequest
        {
            CurriculumId = curriculumId,
            EducationStage = EducationStage.Primary,
            Code = Unique("g"),
            Name = "",
        });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task ReorderSubjects_NegativeDisplayOrder_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();
        var client = api.Client(admin);
        var subject = await CreateSubjectAsync(admin);

        var response = await client.PatchAsJsonAsync("/api/subjects/display-order", new ReorderSubjectsRequest
        {
            Items = [new ReorderSubjectsRequest.SubjectOrderItem { SubjectId = subject.Id, DisplayOrder = -1 }],
        });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.Equal(subject.DisplayOrder, (await client.GetAsync<SubjectResponse>($"/api/subjects/{subject.Id}")).DisplayOrder);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("!!!")]
    public async Task CreateOfficialTopic_InvalidName_ReturnsBadRequest(string name)
    {
        var admin = await api.CreateAdminAsync();

        var response = await PostTopicAsync(api.Client(admin), TestApi.SeededSubjectId, name);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task CreateOfficialTopic_ParentFromAnotherSubject_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();
        var subject = await CreateSubjectAsync(admin);

        var response = await PostTopicAsync(api.Client(admin), subject.Id, Unique("Topic"), TestApi.SeededTopicId);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task CreateOfficialTopic_CustomParent_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();
        var teacher = await CreateTeacherAsync();
        var customParentId = await CreateCustomTopicAsync(teacher, TestApi.SeededSubjectId);

        var response = await PostTopicAsync(api.Client(admin), TestApi.SeededSubjectId, Unique("Topic"), customParentId);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task UpdateOfficialTopic_SelfAsParent_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();
        var subject = await CreateSubjectAsync(admin);
        var id = await CreateOfficialTopicAsync(admin, subject.Id);

        var response = await api.Client(admin).PutAsJsonAsync($"/api/topics/{id}", TopicUpdate(subject.Id, Unique("Topic"), id));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task CreateOfficialTopic_ZeroSubjectId_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();

        var response = await PostTopicAsync(api.Client(admin), 0, Unique("Topic"));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public async Task CreateCustomTopic_BlankName_ReturnsBadRequest(string name)
    {
        var teacher = await CreateTeacherAsync();

        var response = await PostTopicAsync(api.Client(teacher), TestApi.SeededSubjectId, name, custom: true);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task UpdateCustomTopic_BlankName_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();
        var id = await CreateCustomTopicAsync(teacher, TestApi.SeededSubjectId);

        var response = await api.Client(teacher).PutAsJsonAsync($"/api/topics/custom/{id}", TopicUpdate(TestApi.SeededSubjectId, "   "));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    #endregion
}
