using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using QuizMate.Infrastructure.Data;
using QuizMate.Contracts.Assignments.Responses;
using QuizMate.Contracts.Classrooms.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Domain.Enums;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

/// <summary>
/// Classroom management: teaching and enrolled lists, archive and reactivate, join codes, roster approval and removal, groups
/// and the gradebook. Only the owning teacher or an admin manages a classroom; members read it; everyone else gets 404.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class ClassroomTests(QuizMateApiFactory api)
{
    #region Helpers

    private Task<TestUser> CreateTeacherAsync() => api.CreateUserAsync("teacher", PersonaType.Teacher);

    private Task<TestUser> CreateStudentAsync() => api.CreateUserAsync("student");

    private static string UniqueName(string prefix = "Class") => $"{prefix} {Guid.NewGuid():N}";

    private async Task<ClassroomResponse> CreateClassroomAsync(TestUser teacher, bool requireApproval = false, string? name = null)
    {
        var client = api.Client(teacher);
        var classroomId = await (await client.PostAsJsonAsync("/api/classrooms", new
        {
            name = name ?? UniqueName(),
            educationStage = EducationStage.UpperSecondary,
            subjectId = TestApi.SeededSubjectId,
            requireApproval,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);
        return await client.GetAsync<ClassroomResponse>($"/api/classrooms/{classroomId}");
    }

    private Task<HttpResponseMessage> JoinAsync(TestUser student, string joinCode) =>
        api.Client(student).PostAsJsonAsync("/api/classrooms/join", new { joinCode });

    private async Task<JoinClassroomResponse> JoinOkAsync(TestUser student, ClassroomResponse classroom) =>
        await (await JoinAsync(student, classroom.JoinCode)).ShouldHaveStatus<JoinClassroomResponse>(HttpStatusCode.OK);

    private async Task<int> CreateGroupAsync(TestUser teacher, int classroomId, params int[] studentIds) =>
        await (await api.Client(teacher).PostAsJsonAsync($"/api/classrooms/{classroomId}/groups", new
        {
            name = UniqueName("Group"),
            description = "Integration test group",
            studentIds,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

    private static async Task<List<int>> ListIdsAsync(HttpClient client, string url) =>
        (await client.GetAsync<PagingResult<ClassroomResponse>>(url)).Items.Select(classroom => classroom.Id).ToList();

    #endregion

    #region Happy cases

    [Fact]
    public async Task GetTeaching_ReturnsOnlyOwnClassrooms()
    {
        var teacher = await CreateTeacherAsync();
        var otherTeacher = await CreateTeacherAsync();
        var marker = Guid.NewGuid().ToString("N");
        var own = await CreateClassroomAsync(teacher, name: $"Teaching {marker}");
        var foreign = await CreateClassroomAsync(otherTeacher, name: $"Teaching {marker}");

        var page = await api.Client(teacher).GetAsync<PagingResult<ClassroomResponse>>($"/api/classrooms/teaching?search={marker}");

        var item = Assert.Single(page.Items);
        Assert.Equal(own.Id, item.Id);
        Assert.Equal(teacher.Id, item.TeacherId);
        Assert.DoesNotContain(page.Items, classroom => classroom.Id == foreign.Id);
    }

    [Fact]
    public async Task GetTeaching_AsAdmin_ReturnsEveryTeachersClassrooms()
    {
        var admin = await api.CreateAdminAsync();
        var marker = Guid.NewGuid().ToString("N");
        var first = await CreateClassroomAsync(await CreateTeacherAsync(), name: $"Admin {marker}");
        var second = await CreateClassroomAsync(await CreateTeacherAsync(), name: $"Admin {marker}");

        var ids = await ListIdsAsync(api.Client(admin), $"/api/classrooms/teaching?search={marker}");

        Assert.Equal(new[] { first.Id, second.Id }.Order().ToArray(), ids.Order().ToArray());
    }

    [Fact]
    public async Task HostSession_ClassroomOwnerPersistsLink_OtherTeacherForbidden()
    {
        var owner = await CreateTeacherAsync();
        var other = await CreateTeacherAsync();
        var room = await CreateClassroomAsync(owner);
        var quiz = await api.CreateQuizAsync(owner);
        var request = new { quizId = quiz.Id, classroomId = room.Id };
        using var outsider = api.Client(other);
        await (await outsider.PostAsJsonAsync("/api/quiz-sessions", request))
            .ShouldHaveStatus(HttpStatusCode.Forbidden);

        using var host = api.Client(owner);
        var sessionId = await (await host.PostAsJsonAsync("/api/quiz-sessions", request))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);
        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var stored = await db.QuizSessions.AsNoTracking().SingleAsync(session => session.Id == sessionId);
        Assert.Equal(room.Id, stored.ClassroomId);
    }

    [Fact]
    public async Task GetEnrolled_IncludesActiveAndPendingButNotRemoved()
    {
        var teacher = await CreateTeacherAsync();
        var student = await CreateStudentAsync();
        var open = await CreateClassroomAsync(teacher);
        var gated = await CreateClassroomAsync(teacher, requireApproval: true);
        var left = await CreateClassroomAsync(teacher);
        var unrelated = await CreateClassroomAsync(teacher);

        Assert.Equal("Active", (await JoinOkAsync(student, open)).Status);
        Assert.Equal("Pending", (await JoinOkAsync(student, gated)).Status);
        await JoinOkAsync(student, left);
        await (await api.Client(student).DeleteAsync($"/api/classrooms/{left.Id}/members/{student.Id}"))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        var page = await api.Client(student).GetAsync<PagingResult<ClassroomResponse>>("/api/classrooms/enrolled?pageSize=100");
        Assert.Equal("Active", page.Items.Single(item => item.Id == open.Id).MembershipStatus);
        Assert.Equal("Pending", page.Items.Single(item => item.Id == gated.Id).MembershipStatus);
        var ids = page.Items.Select(item => item.Id);

        Assert.Contains(open.Id, ids);
        Assert.Contains(gated.Id, ids);
        Assert.DoesNotContain(left.Id, ids);
        Assert.DoesNotContain(unrelated.Id, ids);
    }

    [Fact]
    public async Task ArchiveAndReactivate_TogglesListingAndJoining()
    {
        var teacher = await CreateTeacherAsync();
        var marker = Guid.NewGuid().ToString("N");
        var classroom = await CreateClassroomAsync(teacher, name: $"Archive {marker}");
        var client = api.Client(teacher);

        var archivedId = await (await client.PostAsync($"/api/classrooms/{classroom.Id}/archive", null))
            .ShouldHaveStatus<int>(HttpStatusCode.OK);
        Assert.Equal(classroom.Id, archivedId);
        Assert.True((await client.GetAsync<ClassroomResponse>($"/api/classrooms/{classroom.Id}")).IsArchived);
        Assert.DoesNotContain(classroom.Id, await ListIdsAsync(client, $"/api/classrooms/teaching?search={marker}"));
        Assert.Contains(classroom.Id, await ListIdsAsync(client, $"/api/classrooms/teaching?search={marker}&includeArchived=true"));
        await (await JoinAsync(await CreateStudentAsync(), classroom.JoinCode)).ShouldHaveStatus(HttpStatusCode.BadRequest);

        await (await client.PostAsync($"/api/classrooms/{classroom.Id}/reactivate", null)).ShouldHaveStatus<int>(HttpStatusCode.OK);
        Assert.False((await client.GetAsync<ClassroomResponse>($"/api/classrooms/{classroom.Id}")).IsArchived);
        Assert.Contains(classroom.Id, await ListIdsAsync(client, $"/api/classrooms/teaching?search={marker}"));
        Assert.Equal("Active", (await JoinOkAsync(await CreateStudentAsync(), classroom)).Status);
    }

    [Fact]
    public async Task RegenerateJoinCode_OldCodeNoLongerJoins()
    {
        var teacher = await CreateTeacherAsync();
        var classroom = await CreateClassroomAsync(teacher);

        var response = await api.Client(teacher).PostAsync($"/api/classrooms/{classroom.Id}/regenerate-join-code", null);
        await response.ShouldHaveStatus(HttpStatusCode.OK);
        // A string action result is written as text/plain; tolerate a JSON-quoted body too.
        var newCode = (await response.Content.ReadAsStringAsync()).Trim().Trim('"');

        Assert.NotEqual(classroom.JoinCode, newCode);
        Assert.Equal(newCode, (await api.Client(teacher).GetAsync<ClassroomResponse>($"/api/classrooms/{classroom.Id}")).JoinCode);
        await (await JoinAsync(await CreateStudentAsync(), classroom.JoinCode)).ShouldHaveStatus(HttpStatusCode.NotFound);
        var joined = await (await JoinAsync(await CreateStudentAsync(), newCode)).ShouldHaveStatus<JoinClassroomResponse>(HttpStatusCode.OK);
        Assert.Equal(classroom.Id, joined.ClassroomId);
    }

    [Fact]
    public async Task GetMembers_OwnerSeesPending_MemberSeesOnlyActive()
    {
        var teacher = await CreateTeacherAsync();
        var active = await CreateStudentAsync();
        var pending = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher, requireApproval: true);
        await JoinOkAsync(active, classroom);
        await JoinOkAsync(pending, classroom);
        await (await api.Client(teacher).PostAsync($"/api/classrooms/{classroom.Id}/members/{active.Id}/approve", null))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        var ownerView = await api.Client(teacher).GetAsync<List<ClassroomMemberResponse>>($"/api/classrooms/{classroom.Id}/members");
        Assert.Equal(2, ownerView.Count);
        Assert.Equal("Active", Assert.Single(ownerView, member => member.StudentId == active.Id).Status);
        Assert.Equal("Pending", Assert.Single(ownerView, member => member.StudentId == pending.Id).Status);
        Assert.Equal(active.UserName, ownerView.Single(member => member.StudentId == active.Id).UserName);

        var memberView = await api.Client(active).GetAsync<List<ClassroomMemberResponse>>($"/api/classrooms/{classroom.Id}/members");
        Assert.Equal(active.Id, Assert.Single(memberView).StudentId);
    }

    [Fact]
    public async Task ApproveMember_PendingStudentBecomesActive()
    {
        var teacher = await CreateTeacherAsync();
        var student = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher, requireApproval: true);
        Assert.Equal("Pending", (await JoinOkAsync(student, classroom)).Status);

        // A pending student cannot read the classroom yet.
        await api.Client(student).GetJsonAsync($"/api/classrooms/{classroom.Id}", HttpStatusCode.NotFound);
        Assert.Equal(1, (await api.Client(teacher).GetAsync<ClassroomResponse>($"/api/classrooms/{classroom.Id}")).PendingMemberCount);

        await (await api.Client(teacher).PostAsync($"/api/classrooms/{classroom.Id}/members/{student.Id}/approve", null))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        var afterApproval = await api.Client(student).GetAsync<ClassroomResponse>($"/api/classrooms/{classroom.Id}");
        Assert.Equal(1, afterApproval.ActiveMemberCount);
        Assert.Equal(0, afterApproval.PendingMemberCount);
    }

    [Fact]
    public async Task RemoveMember_ByOwnerAndBySelf_RemovesFromRoster()
    {
        var teacher = await CreateTeacherAsync();
        var kicked = await CreateStudentAsync();
        var leaver = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher);
        await JoinOkAsync(kicked, classroom);
        await JoinOkAsync(leaver, classroom);

        await (await api.Client(teacher).DeleteAsync($"/api/classrooms/{classroom.Id}/members/{kicked.Id}"))
            .ShouldHaveStatus(HttpStatusCode.NoContent);
        await (await api.Client(leaver).DeleteAsync($"/api/classrooms/{classroom.Id}/members/{leaver.Id}"))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        Assert.Empty(await api.Client(teacher).GetAsync<List<ClassroomMemberResponse>>($"/api/classrooms/{classroom.Id}/members"));
        await api.Client(kicked).GetJsonAsync($"/api/classrooms/{classroom.Id}", HttpStatusCode.NotFound);

        // A removed student can request to rejoin with the code and waits for approval.
        Assert.Equal("Pending", (await JoinOkAsync(kicked, classroom)).Status);
    }

    [Fact]
    public async Task Groups_CreateUpdateSetMembersAndDelete()
    {
        var teacher = await CreateTeacherAsync();
        var first = await CreateStudentAsync();
        var second = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher);
        await JoinOkAsync(first, classroom);
        await JoinOkAsync(second, classroom);
        var client = api.Client(teacher);
        var url = $"/api/classrooms/{classroom.Id}/groups";

        var groupId = await CreateGroupAsync(teacher, classroom.Id, first.Id);
        var created = Assert.Single(await client.GetAsync<List<ClassroomGroupResponse>>(url));
        Assert.Equal(groupId, created.Id);
        Assert.Equal(classroom.Id, created.ClassroomId);
        Assert.Equal(new[] { first.Id }, created.StudentIds);
        Assert.Equal(1, (await client.GetAsync<ClassroomResponse>($"/api/classrooms/{classroom.Id}")).GroupCount);

        var newName = UniqueName("Renamed");
        var updatedId = await (await client.PutAsJsonAsync($"{url}/{groupId}", new { name = newName, description = "Updated" }))
            .ShouldHaveStatus<int>(HttpStatusCode.OK);
        Assert.Equal(groupId, updatedId);

        await (await client.PutAsJsonAsync($"{url}/{groupId}/members", new { studentIds = new[] { second.Id } }))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        var updated = Assert.Single(await client.GetAsync<List<ClassroomGroupResponse>>(url));
        Assert.Equal(newName, updated.Name);
        Assert.Equal("Updated", updated.Description);
        Assert.Equal(new[] { second.Id }, updated.StudentIds);

        await (await client.DeleteAsync($"{url}/{groupId}")).ShouldHaveStatus(HttpStatusCode.NoContent);
        Assert.Empty(await client.GetAsync<List<ClassroomGroupResponse>>(url));
    }

    [Fact]
    public async Task SetGroupMembers_EmptyList_ClearsGroup()
    {
        var teacher = await CreateTeacherAsync();
        var student = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher);
        await JoinOkAsync(student, classroom);
        var groupId = await CreateGroupAsync(teacher, classroom.Id, student.Id);
        var client = api.Client(teacher);

        await (await client.PutAsJsonAsync($"/api/classrooms/{classroom.Id}/groups/{groupId}/members", new { studentIds = Array.Empty<int>() }))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        var group = Assert.Single(await client.GetAsync<List<ClassroomGroupResponse>>($"/api/classrooms/{classroom.Id}/groups"));
        Assert.Empty(group.StudentIds);
    }

    [Fact]
    public async Task GetGradebook_ShowsAttemptsPerStudentAndAssignment()
    {
        var teacher = await CreateTeacherAsync();
        var submitter = await CreateStudentAsync();
        var idle = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher);
        await JoinOkAsync(submitter, classroom);
        await JoinOkAsync(idle, classroom);
        var teacherClient = api.Client(teacher);

        var quizId = await (await teacherClient.PostAsJsonAsync("/api/quizzes", TestApi.QuizRequest(isPublic: false)))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);
        var quiz = await teacherClient.GetAsync<QuizResponse>($"/api/quizzes/{quizId}/draft");
        var assignmentId = await (await teacherClient.PostAsJsonAsync($"/api/classrooms/{classroom.Id}/assignments", new
        {
            quizId,
            title = "Gradebook",
            mode = AssignmentMode.Practice,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        var questions = await api.GetPublishedQuestionsAsync(quiz);
        await (await api.Client(submitter).PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quizId,
            AssignmentId = assignmentId,
            TimeTaken = 30,
            ResultAnswers = questions.Select(question => new SubmitResultAnswerRequest
            {
                QuestionId = question.Id,
                AnswerId = question.Answers.First(answer => answer.IsCorrect).Id,
            }).ToList(),
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        var gradebook = await teacherClient.GetAsync<ClassroomGradebookResponse>($"/api/classrooms/{classroom.Id}/gradebook");

        Assert.Equal(classroom.Id, gradebook.ClassroomId);
        var column = Assert.Single(gradebook.Assignments);
        Assert.Equal(assignmentId, column.AssignmentId);
        Assert.Equal("Practice", column.Mode);
        Assert.Equal(2, gradebook.Students.Count);

        var submitted = Assert.Single(gradebook.Students.Single(row => row.StudentId == submitter.Id).Cells);
        Assert.Equal(1, submitted.AttemptCount);
        Assert.Equal(2m, submitted.BestScore);
        Assert.Equal(1d, submitted.BestPassRate);
        Assert.Equal("Submitted", submitted.SubmissionStatus);

        var notStarted = Assert.Single(gradebook.Students.Single(row => row.StudentId == idle.Id).Cells);
        Assert.Equal(0, notStarted.AttemptCount);
        Assert.Null(notStarted.BestScore);
        Assert.Equal("NotStarted", notStarted.SubmissionStatus);
    }

    [Fact]
    public async Task GetGradebook_StudentOutsideTheTarget_ShowsNotAssigned()
    {
        var teacher = await CreateTeacherAsync();
        var selected = await CreateStudentAsync();
        var other = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher);
        await JoinOkAsync(selected, classroom);
        await JoinOkAsync(other, classroom);
        var teacherClient = api.Client(teacher);
        var quizId = await (await teacherClient.PostAsJsonAsync("/api/quizzes", TestApi.QuizRequest(isPublic: false)))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);
        await (await teacherClient.PostAsJsonAsync($"/api/classrooms/{classroom.Id}/assignments", new
        {
            quizId,
            title = "Selected only",
            targetType = AssignmentTargetType.SelectedStudents,
            targetStudentIds = new[] { selected.Id },
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        var gradebook = await teacherClient.GetAsync<ClassroomGradebookResponse>($"/api/classrooms/{classroom.Id}/gradebook");

        Assert.Equal("NotStarted", Assert.Single(gradebook.Students.Single(row => row.StudentId == selected.Id).Cells).SubmissionStatus);
        Assert.Equal("NotAssigned", Assert.Single(gradebook.Students.Single(row => row.StudentId == other.Id).Cells).SubmissionStatus);
    }

    [Fact]
    public async Task RemoveMember_AlsoRemovesThemFromTheirGroups()
    {
        var teacher = await CreateTeacherAsync();
        var leaving = await CreateStudentAsync();
        var staying = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher);
        await JoinOkAsync(leaving, classroom);
        await JoinOkAsync(staying, classroom);
        await CreateGroupAsync(teacher, classroom.Id, leaving.Id, staying.Id);
        var client = api.Client(teacher);

        await (await client.DeleteAsync($"/api/classrooms/{classroom.Id}/members/{leaving.Id}"))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        var group = Assert.Single(await client.GetAsync<List<ClassroomGroupResponse>>($"/api/classrooms/{classroom.Id}/groups"));
        Assert.Equal(new[] { staying.Id }, group.StudentIds);
    }

    [Fact]
    public async Task RemoveMember_ThenJoinAgain_WaitsForApproval()
    {
        var teacher = await CreateTeacherAsync();
        var student = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher);
        await JoinOkAsync(student, classroom);
        await (await api.Client(teacher).DeleteAsync($"/api/classrooms/{classroom.Id}/members/{student.Id}"))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        var rejoined = await JoinOkAsync(student, classroom);

        Assert.Equal("Pending", rejoined.Status);
    }

    [Fact]
    public async Task AdminCanManageAnyClassroom()
    {
        var teacher = await CreateTeacherAsync();
        var admin = await api.CreateAdminAsync();
        var classroom = await CreateClassroomAsync(teacher);
        var client = api.Client(admin);

        await (await client.PostAsync($"/api/classrooms/{classroom.Id}/archive", null)).ShouldHaveStatus(HttpStatusCode.OK);
        await client.GetJsonAsync($"/api/classrooms/{classroom.Id}/groups");
        await client.GetJsonAsync($"/api/classrooms/{classroom.Id}/gradebook");
    }

    [Fact]
    public async Task MembershipAndLifecycleChanges_PushAccessChangedOnlyToAffectedAccounts()
    {
        var teacher = await CreateTeacherAsync();
        var member = await CreateStudentAsync();
        var outsider = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher, requireApproval: true);
        await using var teacherHub = await HubClient.ConnectAsync(api, teacher);
        await using var memberHub = await HubClient.ConnectAsync(api, member);
        await using var outsiderHub = await HubClient.ConnectAsync(api, outsider);
        var owner = api.Client(teacher);
        const WebSocketEnum.MessageContentType changed = WebSocketEnum.MessageContentType.AccessChanged;

        Assert.Equal("Pending", (await JoinOkAsync(member, classroom)).Status);
        await memberHub.NextAsync(changed);
        await (await owner.PostAsync($"/api/classrooms/{classroom.Id}/members/{member.Id}/approve", null))
            .ShouldHaveStatus(HttpStatusCode.NoContent);
        await memberHub.NextAsync(changed);

        foreach (var action in new[] { "archive", "reactivate" })
        {
            await (await owner.PostAsync($"/api/classrooms/{classroom.Id}/{action}", null)).ShouldHaveStatus(HttpStatusCode.OK);
            var hint = await memberHub.NextAsync(changed);
            Assert.Equal(1, hint.GetProperty("version").GetInt32());
            Assert.Single(hint.EnumerateObject());
            await teacherHub.NextAsync(changed);
        }

        await (await owner.DeleteAsync($"/api/classrooms/{classroom.Id}/members/{member.Id}"))
            .ShouldHaveStatus(HttpStatusCode.NoContent);
        await memberHub.NextAsync(changed);

        // A removed student is no longer affected by deleting the classroom.
        await (await owner.DeleteAsync($"/api/classrooms/{classroom.Id}")).ShouldHaveStatus(HttpStatusCode.NoContent);
        await teacherHub.NextAsync(changed);
        await Assert.ThrowsAsync<TimeoutException>(() => memberHub.NextAsync(changed, timeoutSeconds: 1));
        await Assert.ThrowsAsync<TimeoutException>(() => outsiderHub.NextAsync(changed, timeoutSeconds: 1));
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task ManagementRoutes_Anonymous_ReturnUnauthorized()
    {
        var classroom = await CreateClassroomAsync(await CreateTeacherAsync());
        var client = api.Client();

        await client.GetJsonAsync("/api/classrooms/teaching", HttpStatusCode.Unauthorized);
        await client.GetJsonAsync("/api/classrooms/enrolled", HttpStatusCode.Unauthorized);
        await client.GetJsonAsync($"/api/classrooms/{classroom.Id}/members", HttpStatusCode.Unauthorized);
        await (await client.PostAsync($"/api/classrooms/{classroom.Id}/archive", null)).ShouldHaveStatus(HttpStatusCode.Unauthorized);
        await (await client.DeleteAsync($"/api/classrooms/{classroom.Id}/members/1")).ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task ManagementRoutes_Student_ReturnForbidden()
    {
        var teacher = await CreateTeacherAsync();
        var student = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher);
        await JoinOkAsync(student, classroom);
        var client = api.Client(student);
        var url = $"/api/classrooms/{classroom.Id}";

        // Role-gated routes refuse a student before the classroom is looked up, even a member.
        await client.GetJsonAsync("/api/classrooms/teaching", HttpStatusCode.Forbidden);
        await (await client.PostAsync($"{url}/archive", null)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PostAsync($"{url}/reactivate", null)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PostAsync($"{url}/regenerate-join-code", null)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PostAsync($"{url}/members/{student.Id}/approve", null)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await client.GetJsonAsync($"{url}/groups", HttpStatusCode.Forbidden);
        await (await client.PostAsJsonAsync($"{url}/groups", new { name = "Mine" })).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await client.GetJsonAsync($"{url}/gradebook", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task ManagementRoutes_NonOwnerTeacher_ReturnForbidden()
    {
        var owner = await CreateTeacherAsync();
        var intruder = await CreateTeacherAsync();
        var student = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(owner);
        await JoinOkAsync(student, classroom);
        var groupId = await CreateGroupAsync(owner, classroom.Id, student.Id);
        var client = api.Client(intruder);
        var url = $"/api/classrooms/{classroom.Id}";

        await (await client.PostAsync($"{url}/archive", null)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PostAsync($"{url}/reactivate", null)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PostAsync($"{url}/regenerate-join-code", null)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PostAsync($"{url}/members/{student.Id}/approve", null)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await client.GetJsonAsync($"{url}/groups", HttpStatusCode.Forbidden);
        await (await client.PostAsJsonAsync($"{url}/groups", new { name = "Mine" })).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PutAsJsonAsync($"{url}/groups/{groupId}", new { name = "Mine" })).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PutAsJsonAsync($"{url}/groups/{groupId}/members", new { studentIds = Array.Empty<int>() }))
            .ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.DeleteAsync($"{url}/groups/{groupId}")).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await client.GetJsonAsync($"{url}/gradebook", HttpStatusCode.Forbidden);

        // Read routes hide a classroom the caller neither owns nor belongs to.
        await client.GetJsonAsync(url, HttpStatusCode.NotFound);
        await client.GetJsonAsync($"{url}/members", HttpStatusCode.NotFound);
        await (await client.DeleteAsync($"{url}/members/{student.Id}")).ShouldHaveStatus(HttpStatusCode.NotFound);

        // Nothing changed.
        var afterwards = await api.Client(owner).GetAsync<ClassroomResponse>(url);
        Assert.False(afterwards.IsArchived);
        Assert.Equal(classroom.JoinCode, afterwards.JoinCode);
        Assert.Equal(1, afterwards.GroupCount);
    }

    [Fact]
    public async Task RemoveMember_StudentRemovingAnotherStudent_ReturnsForbidden()
    {
        var teacher = await CreateTeacherAsync();
        var first = await CreateStudentAsync();
        var second = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher);
        await JoinOkAsync(first, classroom);
        await JoinOkAsync(second, classroom);

        await (await api.Client(first).DeleteAsync($"/api/classrooms/{classroom.Id}/members/{second.Id}"))
            .ShouldHaveStatus(HttpStatusCode.Forbidden);

        Assert.Equal(2, (await api.Client(teacher).GetAsync<List<ClassroomMemberResponse>>($"/api/classrooms/{classroom.Id}/members")).Count);
    }

    [Fact]
    public async Task GetMembers_NonMemberStudent_ReturnsNotFound()
    {
        var classroom = await CreateClassroomAsync(await CreateTeacherAsync());

        await api.Client(await CreateStudentAsync()).GetJsonAsync($"/api/classrooms/{classroom.Id}/members", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ManagementRoutes_UnknownClassroom_ReturnNotFound()
    {
        var teacher = await CreateTeacherAsync();
        var client = api.Client(teacher);
        const string url = "/api/classrooms/999999999";

        await (await client.PostAsync($"{url}/archive", null)).ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await client.PostAsync($"{url}/reactivate", null)).ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await client.PostAsync($"{url}/regenerate-join-code", null)).ShouldHaveStatus(HttpStatusCode.NotFound);
        await client.GetJsonAsync($"{url}/members", HttpStatusCode.NotFound);
        await (await client.DeleteAsync($"{url}/members/{teacher.Id}")).ShouldHaveStatus(HttpStatusCode.NotFound);
        await client.GetJsonAsync($"{url}/groups", HttpStatusCode.NotFound);
        await client.GetJsonAsync($"{url}/gradebook", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ApproveMember_AlreadyActive_ReturnsConflict()
    {
        var teacher = await CreateTeacherAsync();
        var student = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher);
        await JoinOkAsync(student, classroom);

        await (await api.Client(teacher).PostAsync($"/api/classrooms/{classroom.Id}/members/{student.Id}/approve", null))
            .ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task ApproveMember_NotAMember_ReturnsNotFound()
    {
        var teacher = await CreateTeacherAsync();
        var stranger = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher, requireApproval: true);

        await (await api.Client(teacher).PostAsync($"/api/classrooms/{classroom.Id}/members/{stranger.Id}/approve", null))
            .ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task RemoveMember_NotAMember_ReturnsNotFound()
    {
        var teacher = await CreateTeacherAsync();
        var stranger = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher);

        await (await api.Client(teacher).DeleteAsync($"/api/classrooms/{classroom.Id}/members/{stranger.Id}"))
            .ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Join_TwiceWhileActive_ReturnsConflict()
    {
        var classroom = await CreateClassroomAsync(await CreateTeacherAsync());
        var student = await CreateStudentAsync();
        await JoinOkAsync(student, classroom);

        await (await JoinAsync(student, classroom.JoinCode)).ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Groups_GroupFromAnotherClassroom_ReturnsNotFound()
    {
        var teacher = await CreateTeacherAsync();
        var first = await CreateClassroomAsync(teacher);
        var second = await CreateClassroomAsync(teacher);
        var groupId = await CreateGroupAsync(teacher, first.Id);
        var client = api.Client(teacher);
        var url = $"/api/classrooms/{second.Id}/groups/{groupId}";

        await (await client.PutAsJsonAsync(url, new { name = "Moved" })).ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await client.PutAsJsonAsync($"{url}/members", new { studentIds = Array.Empty<int>() })).ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await client.DeleteAsync(url)).ShouldHaveStatus(HttpStatusCode.NotFound);
        Assert.Single(await client.GetAsync<List<ClassroomGroupResponse>>($"/api/classrooms/{first.Id}/groups"));
    }

    #endregion

    #region Validation

    [Fact]
    public async Task CreateGroup_EmptyName_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();
        var classroom = await CreateClassroomAsync(teacher);

        await (await api.Client(teacher).PostAsJsonAsync($"/api/classrooms/{classroom.Id}/groups", new { name = "" }))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task UpdateGroup_TooLongName_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();
        var classroom = await CreateClassroomAsync(teacher);
        var groupId = await CreateGroupAsync(teacher, classroom.Id);

        await (await api.Client(teacher).PutAsJsonAsync($"/api/classrooms/{classroom.Id}/groups/{groupId}", new { name = new string('g', 101) }))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Groups_StudentNotActiveMember_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();
        var member = await CreateStudentAsync();
        var pending = await CreateStudentAsync();
        var outsider = await CreateStudentAsync();
        var classroom = await CreateClassroomAsync(teacher, requireApproval: true);
        await JoinOkAsync(member, classroom);
        await JoinOkAsync(pending, classroom);
        await (await api.Client(teacher).PostAsync($"/api/classrooms/{classroom.Id}/members/{member.Id}/approve", null))
            .ShouldHaveStatus(HttpStatusCode.NoContent);
        var client = api.Client(teacher);
        var url = $"/api/classrooms/{classroom.Id}/groups";

        await (await client.PostAsJsonAsync(url, new { name = "Outsiders", studentIds = new[] { member.Id, outsider.Id } }))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);
        await (await client.PostAsJsonAsync(url, new { name = "Pending", studentIds = new[] { pending.Id } }))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);

        var groupId = await CreateGroupAsync(teacher, classroom.Id, member.Id);
        await (await client.PutAsJsonAsync($"{url}/{groupId}/members", new { studentIds = new[] { outsider.Id } }))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);

        Assert.Equal(new[] { member.Id }, Assert.Single(await client.GetAsync<List<ClassroomGroupResponse>>(url)).StudentIds);
    }

    [Fact]
    public async Task ListTeaching_PageSizeOverMax_ReturnsBadRequest()
    {
        var teacher = await CreateTeacherAsync();

        await api.Client(teacher).GetJsonAsync("/api/classrooms/teaching?pageSize=101", HttpStatusCode.BadRequest);
    }

    #endregion
}
