using System.Net;
using System.Net.Http.Json;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Enums;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

/// <summary>
/// Personas are Identity roles a user switches on for themselves (never Admin). Each persona may carry a profile that
/// GET api/auth/me returns alongside the default persona.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class AccountPersonaTests(QuizMateApiFactory api)
{
    #region Helpers

    private const string PersonasUrl = "/api/auth/me/personas";
    private const string DefaultPersonaUrl = "/api/auth/me/default-persona";
    private const string StudentProfileUrl = "/api/auth/me/student-profile";
    private const string TeacherProfileUrl = "/api/auth/me/teacher-profile";

    private Task<UserResponse> GetMeAsync(TestUser user) => api.Client(user).GetAsync<UserResponse>("/api/auth/me");

    /// <summary>Activating a persona returns a fresh token that carries the new role claim.</summary>
    private async Task<(TestUser User, UserResponse Response)> ActivateAsync(TestUser user, PersonaType persona)
    {
        var response = await (await api.Client(user).PostAsJsonAsync(PersonasUrl, new { persona }))
            .ShouldHaveStatus<UserResponse>(HttpStatusCode.OK);
        return (user with { Token = response.Token }, response);
    }

    #endregion

    #region Happy cases

    [Fact]
    public async Task ActivatePersona_StudentActivatesTeacher_AddsRoleProfileAndFreshToken()
    {
        var user = await api.CreateUserAsync("persona");

        var (teacher, response) = await ActivateAsync(user, PersonaType.Teacher);

        Assert.Equal(user.Id, response.Id);
        Assert.Equal("Teacher", response.Role);
        Assert.Contains("Teacher", response.Personas);
        Assert.Contains("Student", response.Personas);
        Assert.NotNull(response.TeacherProfile);
        Assert.False(string.IsNullOrEmpty(response.Token));
        // Activation does not change the default persona.
        Assert.Equal("Student", response.DefaultPersona);

        var me = await GetMeAsync(teacher);
        Assert.Contains("Teacher", me.Personas);
        Assert.NotNull(me.TeacherProfile);
        Assert.NotNull(me.StudentProfile);
    }

    [Fact]
    public async Task ActivatePersona_FreshToken_UnlocksTeacherOnlyEndpoint()
    {
        var user = await api.CreateUserAsync("persona");
        var (teacher, _) = await ActivateAsync(user, PersonaType.Teacher);

        var response = await api.Client(teacher).PutAsJsonAsync(TeacherProfileUrl, new { bio = "New teacher" });

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        Assert.Equal("New teacher", (await GetMeAsync(teacher)).TeacherProfile!.Bio);
    }

    [Fact]
    public async Task ActivatePersona_TeacherActivatesStudent_CreatesEmptyStudentProfile()
    {
        var user = await api.CreateUserAsync("persona", PersonaType.Teacher);
        Assert.Null((await GetMeAsync(user)).StudentProfile);

        var (student, response) = await ActivateAsync(user, PersonaType.Student);

        Assert.Contains("Student", response.Personas);
        Assert.NotNull(response.StudentProfile);
        Assert.Null(response.StudentProfile!.GradeId);
        Assert.NotNull((await GetMeAsync(student)).StudentProfile);
    }

    [Fact]
    public async Task ActivatePersona_Parent_ResolvesParentRoleOverStudent()
    {
        var user = await api.CreateUserAsync("persona");

        var (_, response) = await ActivateAsync(user, PersonaType.Parent);

        Assert.Equal("Parent", response.Role);
        Assert.Contains("Parent", response.Personas);
        Assert.Null(response.TeacherProfile);
    }

    [Fact]
    public async Task ActivatePersona_AlreadyActive_ReturnsSameProfile()
    {
        var user = await api.CreateUserAsync("persona");
        var before = await GetMeAsync(user);

        var (_, response) = await ActivateAsync(user, PersonaType.Student);

        Assert.Equal(before.Personas.Order(), response.Personas.Order());
        Assert.Equal("Student", response.Role);
        // The existing token stays valid: nothing was rotated.
        Assert.Equal(user.Id, (await GetMeAsync(user)).Id);
    }

    [Fact]
    public async Task SetDefaultPersona_ActivatedPersona_ReturnsNoContentAndPersists()
    {
        var user = await api.CreateUserAsync("persona", PersonaType.Student, PersonaType.Teacher);
        Assert.Equal("Student", (await GetMeAsync(user)).DefaultPersona);

        var response = await api.Client(user).PatchAsJsonAsync(DefaultPersonaUrl, new { persona = PersonaType.Teacher });

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        Assert.Equal("Teacher", (await GetMeAsync(user)).DefaultPersona);
    }

    [Fact]
    public async Task SetDefaultPersona_AfterActivation_AcceptsNewPersona()
    {
        var user = await api.CreateUserAsync("persona");
        var (parent, _) = await ActivateAsync(user, PersonaType.Parent);

        var response = await api.Client(parent).PatchAsJsonAsync(DefaultPersonaUrl, new { persona = PersonaType.Parent });

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        Assert.Equal("Parent", (await GetMeAsync(parent)).DefaultPersona);
    }

    [Fact]
    public async Task UpdateStudentProfile_AllFields_ReturnsNoContentAndMeReflectsProfile()
    {
        var student = await api.CreateUserAsync("persona");

        var response = await api.Client(student).PutAsJsonAsync(StudentProfileUrl, new
        {
            educationStage = EducationStage.UpperSecondary,
            curriculumId = TestApi.SeededCurriculumId,
            gradeId = TestApi.SeededGradeId,
            favoriteSubjectIds = new[] { TestApi.SeededSubjectId, TestApi.SeededSubjectId },
            learningGoal = "  Pass the final exam  ",
        });

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        var profile = (await GetMeAsync(student)).StudentProfile;
        Assert.NotNull(profile);
        Assert.Equal("UpperSecondary", profile.EducationStage);
        Assert.Equal(TestApi.SeededCurriculumId, profile.CurriculumId);
        Assert.Equal(TestApi.SeededGradeId, profile.GradeId);
        Assert.Equal("Pass the final exam", profile.LearningGoal);
        Assert.Equal(new[] { TestApi.SeededSubjectId }, profile.FavoriteSubjectIds!);
    }

    [Fact]
    public async Task StudentPreferences_DismissalSurvivesInvalidFavorite()
    {
        var student = await api.CreateUserAsync("prefs");
        var client = api.Client(student);
        await (await client.PutAsJsonAsync(StudentProfileUrl, new
        {
            curriculumId = TestApi.SeededCurriculumId,
            onboardingDismissed = true,
        })).ShouldHaveStatus(HttpStatusCode.NoContent);

        await (await client.PutAsJsonAsync(StudentProfileUrl, new
        {
            gradeId = TestApi.SeededGradeId,
            favoriteSubjectIds = new[] { int.MaxValue },
            onboardingDismissed = false,
        })).ShouldHaveStatus(HttpStatusCode.BadRequest);

        var profile = (await GetMeAsync(student)).StudentProfile!;
        Assert.True(profile.OnboardingDismissed);
        Assert.Null(profile.GradeId);
        Assert.Null(profile.FavoriteSubjectIds);
    }

    [Fact]
    public async Task UpdateStudentProfile_SecondPut_ReplacesEveryField()
    {
        var student = await api.CreateUserAsync("persona");
        var client = api.Client(student);
        await (await client.PutAsJsonAsync(StudentProfileUrl, new
        {
            educationStage = EducationStage.Primary,
            curriculumId = TestApi.SeededCurriculumId,
            gradeId = TestApi.SeededGradeId,
            learningGoal = "First goal",
        })).ShouldHaveStatus(HttpStatusCode.NoContent);

        var response = await client.PutAsJsonAsync(StudentProfileUrl, new { learningGoal = "Second goal" });

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        var profile = (await GetMeAsync(student)).StudentProfile!;
        Assert.Equal("Second goal", profile.LearningGoal);
        Assert.Null(profile.EducationStage);
        Assert.Null(profile.CurriculumId);
        Assert.Null(profile.GradeId);

        var signedIn = await api.LoginAsync(student.Email, student.Password);
        var repaired = (await GetMeAsync(signedIn)).StudentProfile!;
        Assert.Equal(TestApi.SeededCurriculumId, repaired.CurriculumId);
        Assert.Equal("Second goal", repaired.LearningGoal);
        Assert.Null(repaired.GradeId);
    }

    [Fact]
    public async Task UpdateTeacherProfile_AllFields_ReturnsNoContentAndMeReflectsProfile()
    {
        var teacher = await api.CreateUserAsync("persona", PersonaType.Teacher);

        var response = await api.Client(teacher).PutAsJsonAsync(TeacherProfileUrl, new
        {
            bio = "  Maths teacher  ",
            specialization = "Algebra",
            organizationName = "   ",
        });

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        var profile = (await GetMeAsync(teacher)).TeacherProfile;
        Assert.NotNull(profile);
        Assert.Equal("Maths teacher", profile.Bio);
        Assert.Equal("Algebra", profile.Specialization);
        Assert.Null(profile.OrganizationName);
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task ActivatePersona_Admin_ReturnsBadRequestAndKeepsRoles()
    {
        var user = await api.CreateUserAsync("persona");

        var response = await api.Client(user).PostAsJsonAsync(PersonasUrl, new { persona = PersonaType.Admin });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.DoesNotContain("Admin", (await GetMeAsync(user)).Personas);
    }

    [Fact]
    public async Task ActivatePersona_UndefinedPersona_ReturnsBadRequest()
    {
        var user = await api.CreateUserAsync("persona");

        var response = await api.Client(user).PostAsJsonAsync(PersonasUrl, new { persona = 99 });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task ActivatePersona_WithoutToken_ReturnsUnauthorized()
    {
        var response = await api.Client().PostAsJsonAsync(PersonasUrl, new { persona = PersonaType.Teacher });

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task SetDefaultPersona_NotActivated_ReturnsForbiddenAndKeepsDefault()
    {
        var user = await api.CreateUserAsync("persona");

        var response = await api.Client(user).PatchAsJsonAsync(DefaultPersonaUrl, new { persona = PersonaType.Teacher });

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.Equal("Student", (await GetMeAsync(user)).DefaultPersona);
    }

    [Fact]
    public async Task SetDefaultPersona_AdminForNonAdmin_ReturnsForbidden()
    {
        var user = await api.CreateUserAsync("persona");

        var response = await api.Client(user).PatchAsJsonAsync(DefaultPersonaUrl, new { persona = PersonaType.Admin });

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task SetDefaultPersona_UndefinedPersona_ReturnsBadRequest()
    {
        var user = await api.CreateUserAsync("persona");

        var response = await api.Client(user).PatchAsJsonAsync(DefaultPersonaUrl, new { persona = 99 });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task SetDefaultPersona_WithoutToken_ReturnsUnauthorized()
    {
        var response = await api.Client().PatchAsJsonAsync(DefaultPersonaUrl, new { persona = PersonaType.Student });

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task UpdateStudentProfile_TeacherOnly_ReturnsForbidden()
    {
        var teacher = await api.CreateUserAsync("persona", PersonaType.Teacher);

        var response = await api.Client(teacher).PutAsJsonAsync(StudentProfileUrl, new { learningGoal = "Goal" });

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.Null((await GetMeAsync(teacher)).StudentProfile);
    }

    [Fact]
    public async Task UpdateStudentProfile_WithoutToken_ReturnsUnauthorized()
    {
        var response = await api.Client().PutAsJsonAsync(StudentProfileUrl, new { learningGoal = "Goal" });

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task UpdateStudentProfile_UnknownCurriculum_ReturnsNotFound()
    {
        var student = await api.CreateUserAsync("persona");

        var response = await api.Client(student).PutAsJsonAsync(StudentProfileUrl, new { curriculumId = int.MaxValue });

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task UpdateStudentProfile_UnknownGrade_ReturnsNotFound()
    {
        var student = await api.CreateUserAsync("persona");

        var response = await api.Client(student).PutAsJsonAsync(StudentProfileUrl, new { gradeId = int.MaxValue });

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task UpdateTeacherProfile_StudentOnly_ReturnsForbidden()
    {
        var student = await api.CreateUserAsync("persona");

        var response = await api.Client(student).PutAsJsonAsync(TeacherProfileUrl, new { bio = "Bio" });

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.Null((await GetMeAsync(student)).TeacherProfile);
    }

    [Fact]
    public async Task UpdateTeacherProfile_WithoutToken_ReturnsUnauthorized()
    {
        var response = await api.Client().PutAsJsonAsync(TeacherProfileUrl, new { bio = "Bio" });

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    #endregion

    #region Validation

    [Fact]
    public async Task ActivatePersona_PersonaAsName_ReturnsValidationError()
    {
        var user = await api.CreateUserAsync("persona");

        // The API binds enums as numbers; a name is not a valid value.
        var response = await api.Client(user).PostAsJsonAsync(PersonasUrl, new { persona = "Teacher" });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task UpdateStudentProfile_ZeroCurriculumId_ReturnsValidationErrors()
    {
        var student = await api.CreateUserAsync("persona");

        var response = await api.Client(student).PutAsJsonAsync(StudentProfileUrl, new { curriculumId = 0 });

        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]?["CurriculumId"]);
    }

    [Fact]
    public async Task UpdateStudentProfile_LearningGoalTooLong_ReturnsValidationErrors()
    {
        var student = await api.CreateUserAsync("persona");

        var response = await api.Client(student).PutAsJsonAsync(StudentProfileUrl, new
        {
            learningGoal = new string('g', StudentProfile.LearningGoalMaxLength + 1),
        });

        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]?["LearningGoal"]);
    }

    [Fact]
    public async Task UpdateStudentProfile_UndefinedEducationStage_ReturnsBadRequest()
    {
        var student = await api.CreateUserAsync("persona");

        var response = await api.Client(student).PutAsJsonAsync(StudentProfileUrl, new { educationStage = 99 });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task UpdateTeacherProfile_BioTooLong_ReturnsValidationErrors()
    {
        var teacher = await api.CreateUserAsync("persona", PersonaType.Teacher);

        var response = await api.Client(teacher).PutAsJsonAsync(TeacherProfileUrl, new
        {
            bio = new string('b', TeacherProfile.BioMaxLength + 1),
        });

        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]?["Bio"]);
    }

    [Fact]
    public async Task UpdateTeacherProfile_SpecializationTooLong_ReturnsValidationErrors()
    {
        var teacher = await api.CreateUserAsync("persona", PersonaType.Teacher);

        var response = await api.Client(teacher).PutAsJsonAsync(TeacherProfileUrl, new
        {
            specialization = new string('s', TeacherProfile.SpecializationMaxLength + 1),
        });

        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]?["Specialization"]);
    }

    #endregion
}
