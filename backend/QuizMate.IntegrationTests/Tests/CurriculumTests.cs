using System.Net;
using System.Net.Http.Json;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class CurriculumTests(QuizMateApiFactory api)
{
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

    #region Happy cases

    [Fact]
    public async Task GetCurriculums_Anonymous_ReturnsSeededCurriculums()
    {
        var body = await api.Client().GetJsonAsync("/api/curriculums");

        Assert.Contains("VN-MOET", body.ToJsonString());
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
    public async Task GetSubjects_ByGrade_IncludesSeededSubject()
    {
        var body = await api.Client().GetAsync<PagingResult<SubjectResponse>>(
            $"/api/subjects?gradeId={TestApi.SeededGradeId}&pageSize=100");

        Assert.Contains(body.Items, subject => subject.Id == TestApi.SeededSubjectId);
    }

    [Fact]
    public async Task GetTopics_SeededSubject_ReturnsOfficialTopic()
    {
        var body = await api.Client().GetAsync<List<TopicResponse>>($"/api/subjects/{TestApi.SeededSubjectId}/topics");

        Assert.Contains(body, topic => topic.Id == TestApi.SeededTopicId);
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

    #endregion

    #region Failure cases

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

    #endregion
}
