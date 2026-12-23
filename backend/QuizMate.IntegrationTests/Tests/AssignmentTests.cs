using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using QuizMate.Infrastructure.Data;
using QuizMate.Contracts.Assignments.Responses;
using QuizMate.Contracts.Classrooms.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Domain.Enums;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

/// <summary>
/// Assignments pin a published quiz to a classroom and target the whole class, a group or selected students. Only targeted
/// active members see and submit them; the owning teacher edits, closes, reopens, deletes and reads submissions.
/// Exam-mode answer hiding is covered by <see cref="AssignmentExamModeTests"/>.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class AssignmentTests(QuizMateApiFactory api)
{
    #region Helpers

    private sealed record ClassSetup(TestUser Teacher, int ClassroomId, QuizResponse Quiz, List<TestUser> Students);

    /// <summary>A teacher, a private published quiz and a classroom the given number of students have joined.</summary>
    private async Task<ClassSetup> CreateClassAsync(int studentCount = 1)
    {
        var teacher = await api.CreateUserAsync("teacher", PersonaType.Teacher);
        var teacherClient = api.Client(teacher);

        var quizId = await (await teacherClient.PostAsJsonAsync("/api/quizzes", TestApi.QuizRequest(isPublic: false)))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);
        var quiz = await teacherClient.GetAsync<QuizResponse>($"/api/quizzes/{quizId}/draft");

        var classroomId = await (await teacherClient.PostAsJsonAsync("/api/classrooms", new
        {
            name = $"Class {Guid.NewGuid():N}",
            educationStage = EducationStage.UpperSecondary,
            subjectId = TestApi.SeededSubjectId,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);
        var classroom = await teacherClient.GetAsync<ClassroomResponse>($"/api/classrooms/{classroomId}");

        var students = new List<TestUser>();
        for (var index = 0; index < studentCount; index++)
        {
            var student = await api.CreateUserAsync("student");
            await (await api.Client(student).PostAsJsonAsync("/api/classrooms/join", new { joinCode = classroom.JoinCode }))
                .ShouldHaveStatus(HttpStatusCode.OK);
            students.Add(student);
        }

        return new ClassSetup(teacher, classroomId, quiz, students);
    }

    private static object AssignmentRequest(int quizId
        , string? title = null
        , AssignmentTargetType targetType = AssignmentTargetType.WholeClass
        , int? targetGroupId = null
        , int[]? targetStudentIds = null
        , AssignmentMode mode = AssignmentMode.Practice
        , DateTime? startAt = null
        , DateTime? dueAt = null
        , int? maxAttempts = null
        , bool shuffleQuestions = false
        , bool shuffleAnswers = false) => new
        {
            quizId,
            title = title ?? $"Assignment {Guid.NewGuid():N}",
            instructions = "Answer every question.",
            targetType,
            targetGroupId,
            targetStudentIds = targetStudentIds ?? Array.Empty<int>(),
            mode,
            startAt,
            dueAt,
            maxAttempts,
            shuffleQuestions,
            shuffleAnswers,
            showCorrectAnswersAfterDue = true,
        };

    private Task<HttpResponseMessage> PostAssignmentAsync(ClassSetup setup, object request) =>
        api.Client(setup.Teacher).PostAsJsonAsync($"/api/classrooms/{setup.ClassroomId}/assignments", request);

    private async Task<int> CreateAssignmentAsync(ClassSetup setup, object? request = null) =>
        await (await PostAssignmentAsync(setup, request ?? AssignmentRequest(setup.Quiz.Id)))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);

    private async Task<int> CreateGroupAsync(ClassSetup setup, params int[] studentIds) =>
        await (await api.Client(setup.Teacher).PostAsJsonAsync($"/api/classrooms/{setup.ClassroomId}/groups", new
        {
            name = $"Group {Guid.NewGuid():N}",
            studentIds,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

    private async Task<HttpResponseMessage> SubmitAsync(ClassSetup setup, TestUser student, int assignmentId, int? expectedAttemptCount = null)
    {
        var questions = await api.GetPublishedQuestionsAsync(setup.Quiz);
        return await api.Client(student).PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = setup.Quiz.Id,
            AssignmentId = assignmentId,
            ExpectedAttemptCount = expectedAttemptCount,
            TimeTaken = 30,
            ResultAnswers = questions.Select(question => new SubmitResultAnswerRequest
            {
                QuestionId = question.Id,
                AnswerId = question.Answers.First(answer => answer.IsCorrect).Id,
            }).ToList(),
        });
    }

    private async Task<int> SubmitCreatedAsync(ClassSetup setup, TestUser student, int assignmentId) =>
        await (await SubmitAsync(setup, student, assignmentId)).ShouldHaveStatus<int>(HttpStatusCode.Created);

    private async Task<List<int>> MineAsync(TestUser student) =>
        (await api.Client(student).GetAsync<PagingResult<AssignmentResponse>>("/api/assignments/mine?pageSize=100"))
            .Items.Select(assignment => assignment.Id).ToList();

    #endregion

    #region Happy cases

    [Fact]
    public async Task Managed_submissions_respect_targets_ownership_and_attempts()
    {
        var setup = await CreateClassAsync(studentCount: 2);
        var student = setup.Students[0];
        var id = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id,
            targetType: AssignmentTargetType.SelectedStudents, targetStudentIds: [student.Id]));
        var url = $"/api/assignments/submissions?assignmentId={id}";
        var teacher = api.Client(setup.Teacher);
        var page = await teacher.GetAsync<PagingResult<ManagedSubmissionResponse>>(url);
        Assert.Equal(student.Id, Assert.Single(page.Items).StudentId);
        Assert.Equal("NotStarted", page.Items[0].SubmissionStatus);
        var other = await api.CreateUserAsync("other", PersonaType.Teacher);
        Assert.Empty((await api.Client(other).GetAsync<PagingResult<ManagedSubmissionResponse>>(url)).Items);
        Assert.Equal(HttpStatusCode.Forbidden, (await api.Client(student).GetAsync(url)).StatusCode);

        await SubmitCreatedAsync(setup, student, id);
        var submitted = await teacher.GetAsync<PagingResult<ManagedSubmissionResponse>>(url + "&status=Submitted");
        Assert.Equal(1, Assert.Single(submitted.Items).AttemptCount);
        Assert.Empty((await teacher.GetAsync<PagingResult<ManagedSubmissionResponse>>(url + "&status=NotStarted")).Items);
    }

    [Fact]
    public async Task Search_FiltersBeforePagingAndRespectsGroupAndClassroomAccess()
    {
        var setup = await CreateClassAsync(studentCount: 2);
        var student = setup.Students[0];
        var groupId = await CreateGroupAsync(setup, student.Id);
        var request = AssignmentRequest(setup.Quiz.Id, "Algebra review", AssignmentTargetType.Group, groupId);
        var first = await CreateAssignmentAsync(setup, request);
        var second = await CreateAssignmentAsync(setup, request);
        await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id, "Geometry"));

        var classroom = $"/api/classrooms/{setup.ClassroomId}/assignments";
        const string filter = "?search=%20Algebra%20&mode=Practice&status=Published&pageSize=1";
        foreach (var path in new[] { classroom, "/api/assignments/mine" })
        {
            var client = api.Client(student);
            var all = await client.GetAsync<PagingResult<AssignmentResponse>>(path + "?search=Algebra");
            var page = await client.GetAsync<PagingResult<AssignmentResponse>>(path + filter + "&page=2");
            Assert.Equal(2, page.TotalCount);
            Assert.Equal(all.Items.Last().Id, Assert.Single(page.Items).Id);
            Assert.Equal(new[] { first, second }.OrderBy(id => id), all.Items.Select(item => item.Id).OrderBy(id => id));
            Assert.Empty((await client.GetAsync<PagingResult<AssignmentResponse>>(path + "?search=Unknown")).Items);
            Assert.Empty((await client.GetAsync<PagingResult<AssignmentResponse>>(path + "?search=Algebra&mode=Exam")).Items);
            var other = await api.Client(setup.Students[1]).GetAsync<PagingResult<AssignmentResponse>>(path + filter);
            Assert.Equal(0, other.TotalCount);
        }

        var outsider = await api.CreateUserAsync("student");
        await (await api.Client(outsider).GetAsync(classroom + filter)).ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Create_WholeClass_VisibleToEveryMember()
    {
        var setup = await CreateClassAsync(studentCount: 2);
        var dueAt = DateTime.UtcNow.AddDays(3);

        var assignmentId = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id
            , title: "Whole class"
            , dueAt: dueAt
            , maxAttempts: 3));

        var assignment = await api.Client(setup.Teacher).GetAsync<AssignmentResponse>($"/api/assignments/{assignmentId}");
        Assert.Equal(setup.ClassroomId, assignment.ClassroomId);
        Assert.Equal(setup.Quiz.Id, assignment.QuizId);
        Assert.Equal(setup.Quiz.PublishedId, assignment.PublishedId);
        Assert.Equal(setup.Teacher.Id, assignment.CreatedById);
        Assert.Equal("Whole class", assignment.Title);
        Assert.Equal("WholeClass", assignment.TargetType);
        Assert.Equal("Practice", assignment.Mode);
        Assert.Equal("Published", assignment.Status);
        Assert.Equal(3, assignment.MaxAttempts);
        Assert.Equal(0, assignment.SubmissionCount);
        Assert.NotNull(assignment.DueAt);

        foreach (var student in setup.Students)
        {
            Assert.Contains(assignmentId, await MineAsync(student));
            Assert.Equal(assignmentId, (await api.Client(student).GetAsync<AssignmentResponse>($"/api/assignments/{assignmentId}")).Id);
        }
    }

    [Fact]
    public async Task Create_Group_VisibleOnlyToGroupMembers()
    {
        var setup = await CreateClassAsync(studentCount: 2);
        var (inGroup, outside) = (setup.Students[0], setup.Students[1]);
        var groupId = await CreateGroupAsync(setup, inGroup.Id);

        var assignmentId = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id
            , targetType: AssignmentTargetType.Group
            , targetGroupId: groupId));

        var assignment = await api.Client(setup.Teacher).GetAsync<AssignmentResponse>($"/api/assignments/{assignmentId}");
        Assert.Equal("Group", assignment.TargetType);
        Assert.Equal(groupId, assignment.TargetGroupId);

        Assert.Contains(assignmentId, await MineAsync(inGroup));
        Assert.DoesNotContain(assignmentId, await MineAsync(outside));
        await api.Client(inGroup).GetJsonAsync($"/api/assignments/{assignmentId}");
        await api.Client(outside).GetJsonAsync($"/api/assignments/{assignmentId}", HttpStatusCode.NotFound);
        await SubmitCreatedAsync(setup, inGroup, assignmentId);
    }

    [Fact]
    public async Task Create_SelectedStudents_VisibleOnlyToSelected()
    {
        var setup = await CreateClassAsync(studentCount: 2);
        var (selected, other) = (setup.Students[0], setup.Students[1]);

        var assignmentId = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id
            , targetType: AssignmentTargetType.SelectedStudents
            , targetStudentIds: [selected.Id]));

        var assignment = await api.Client(setup.Teacher).GetAsync<AssignmentResponse>($"/api/assignments/{assignmentId}");
        Assert.Equal("SelectedStudents", assignment.TargetType);
        Assert.Equal(new[] { selected.Id }, assignment.TargetStudentIds);

        Assert.Contains(assignmentId, await MineAsync(selected));
        Assert.DoesNotContain(assignmentId, await MineAsync(other));
        await api.Client(other).GetJsonAsync($"/api/assignments/{assignmentId}", HttpStatusCode.NotFound);

        // A targeted student does not see which classmates the assignment targets.
        var studentClient = api.Client(selected);
        Assert.Empty((await studentClient.GetAsync<AssignmentResponse>($"/api/assignments/{assignmentId}")).TargetStudentIds);
        Assert.Empty((await studentClient.GetAsync<PagingResult<AssignmentResponse>>("/api/assignments/mine")).Items
            .Single(item => item.Id == assignmentId).TargetStudentIds);
        Assert.Empty((await studentClient.GetAsync<PagingResult<AssignmentResponse>>($"/api/classrooms/{setup.ClassroomId}/assignments")).Items
            .Single(item => item.Id == assignmentId).TargetStudentIds);
    }

    [Fact]
    public async Task Mine_ExcludesArchivedClassroomsAndRemovedMembers()
    {
        var setup = await CreateClassAsync(studentCount: 2);
        var (stays, leaves) = (setup.Students[0], setup.Students[1]);
        var assignmentId = await CreateAssignmentAsync(setup);

        await (await api.Client(leaves).DeleteAsync($"/api/classrooms/{setup.ClassroomId}/members/{leaves.Id}"))
            .ShouldHaveStatus(HttpStatusCode.NoContent);
        Assert.DoesNotContain(assignmentId, await MineAsync(leaves));
        Assert.Contains(assignmentId, await MineAsync(stays));

        await (await api.Client(setup.Teacher).PostAsync($"/api/classrooms/{setup.ClassroomId}/archive", null))
            .ShouldHaveStatus(HttpStatusCode.OK);
        Assert.DoesNotContain(assignmentId, await MineAsync(stays));
    }

    [Fact]
    public async Task Update_ChangesSettingsAndTargeting()
    {
        var setup = await CreateClassAsync(studentCount: 2);
        var (selected, other) = (setup.Students[0], setup.Students[1]);
        var assignmentId = await CreateAssignmentAsync(setup);
        var startAt = DateTime.UtcNow.AddHours(-1);
        var dueAt = DateTime.UtcNow.AddDays(2);

        var updatedId = await (await api.Client(setup.Teacher).PutAsJsonAsync($"/api/assignments/{assignmentId}", new
        {
            title = "Renamed",
            instructions = "New instructions",
            targetType = AssignmentTargetType.SelectedStudents,
            targetStudentIds = new[] { selected.Id },
            mode = AssignmentMode.Exam,
            startAt,
            dueAt,
            maxAttempts = 2,
            shuffleQuestions = true,
            shuffleAnswers = true,
            showCorrectAnswersAfterDue = false,
        })).ShouldHaveStatus<int>(HttpStatusCode.OK);
        Assert.Equal(assignmentId, updatedId);

        var assignment = await api.Client(setup.Teacher).GetAsync<AssignmentResponse>($"/api/assignments/{assignmentId}");
        Assert.Equal("Renamed", assignment.Title);
        Assert.Equal("New instructions", assignment.Instructions);
        Assert.Equal("SelectedStudents", assignment.TargetType);
        Assert.Equal(new[] { selected.Id }, assignment.TargetStudentIds);
        Assert.Equal("Exam", assignment.Mode);
        Assert.Equal(2, assignment.MaxAttempts);
        Assert.True(assignment.ShuffleQuestions);
        Assert.True(assignment.ShuffleAnswers);
        Assert.False(assignment.ShowCorrectAnswersAfterDue);
        Assert.NotNull(assignment.StartAt);

        Assert.Contains(assignmentId, await MineAsync(selected));
        Assert.DoesNotContain(assignmentId, await MineAsync(other));
    }

    [Fact]
    public async Task CloseThenReopen_RefusesThenAcceptsSubmissions()
    {
        var setup = await CreateClassAsync();
        var student = setup.Students[0];
        var assignmentId = await CreateAssignmentAsync(setup);
        var teacherClient = api.Client(setup.Teacher);

        var closedId = await (await teacherClient.PostAsync($"/api/assignments/{assignmentId}/close", null))
            .ShouldHaveStatus<int>(HttpStatusCode.OK);
        Assert.Equal(assignmentId, closedId);
        Assert.Equal("Closed", (await teacherClient.GetAsync<AssignmentResponse>($"/api/assignments/{assignmentId}")).Status);
        await (await SubmitAsync(setup, student, assignmentId)).ShouldHaveStatus(HttpStatusCode.Conflict);

        await (await teacherClient.PostAsync($"/api/assignments/{assignmentId}/reopen", null)).ShouldHaveStatus<int>(HttpStatusCode.OK);
        Assert.Equal("Published", (await teacherClient.GetAsync<AssignmentResponse>($"/api/assignments/{assignmentId}")).Status);
        await SubmitCreatedAsync(setup, student, assignmentId);
    }

    [Fact]
    public async Task Delete_RemovesAssignmentButKeepsResults()
    {
        var setup = await CreateClassAsync();
        var student = setup.Students[0];
        var assignmentId = await CreateAssignmentAsync(setup);
        var resultId = await SubmitCreatedAsync(setup, student, assignmentId);

        await (await api.Client(setup.Teacher).DeleteAsync($"/api/assignments/{assignmentId}"))
            .ShouldHaveStatus(HttpStatusCode.NoContent);

        await api.Client(setup.Teacher).GetJsonAsync($"/api/assignments/{assignmentId}", HttpStatusCode.NotFound);
        Assert.DoesNotContain(assignmentId, await MineAsync(student));
        // The result's assignment link is set to null rather than the attempt being deleted.
        await api.Client(student).GetJsonAsync($"/api/results/{resultId}");
    }

    [Fact]
    public async Task GetSubmissions_CountsAttemptsAndFlagsLate()
    {
        var setup = await CreateClassAsync(studentCount: 3);
        var (twice, late, idle) = (setup.Students[0], setup.Students[1], setup.Students[2]);
        var onTime = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id, dueAt: DateTime.UtcNow.AddDays(1)));
        // A practice assignment keeps accepting work after its due date; those attempts are late.
        var pastDue = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id, dueAt: DateTime.UtcNow.AddMinutes(-5)));

        var first = await SubmitCreatedAsync(setup, twice, onTime);
        await SubmitCreatedAsync(setup, twice, onTime);

        // Simulate equal pass rates with different point scales. The later 2/2 must beat 1/1.
        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await db.Results.Where(result => result.Id == first)
            .ExecuteUpdateAsync(update => update.SetProperty(result => result.Score, 1m)
                .SetProperty(result => result.MaxScore, 1m));

        await SubmitCreatedAsync(setup, late, pastDue);

        var teacherClient = api.Client(setup.Teacher);
        var onTimeRows = await teacherClient.GetAsync<List<AssignmentSubmissionSummaryResponse>>($"/api/assignments/{onTime}/submissions");
        Assert.Equal(3, onTimeRows.Count);
        var twiceRow = onTimeRows.Single(row => row.StudentId == twice.Id);
        Assert.Equal(2, twiceRow.AttemptCount);
        Assert.Equal(2m, twiceRow.BestScore);
        Assert.Equal(2m, twiceRow.MaxScore);
        Assert.Equal(1d, twiceRow.BestPassRate);
        Assert.True(twiceRow.IsPassed);
        Assert.NotNull(twiceRow.BestResultId);
        Assert.NotEqual(first, twiceRow.BestResultId);
        var resultUrl = $"/api/results/{twiceRow.BestResultId}";
        await (await teacherClient.GetAsync(resultUrl)).ShouldHaveStatus(HttpStatusCode.OK);
        await (await api.Client(idle).GetAsync(resultUrl)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.NotNull(twiceRow.LastSubmittedAt);
        Assert.False(twiceRow.IsLate);
        Assert.Equal("Submitted", twiceRow.SubmissionStatus);
        var idleRow = onTimeRows.Single(row => row.StudentId == idle.Id);
        Assert.Equal(0, idleRow.AttemptCount);
        Assert.Null(idleRow.BestScore);
        Assert.Null(idleRow.BestResultId);
        Assert.Null(idleRow.IsPassed);
        Assert.False(idleRow.IsLate);
        Assert.Equal("NotStarted", idleRow.SubmissionStatus);
        Assert.Equal(2, (await teacherClient.GetAsync<AssignmentResponse>($"/api/assignments/{onTime}")).SubmissionCount);

        var lateRow = (await teacherClient.GetAsync<List<AssignmentSubmissionSummaryResponse>>($"/api/assignments/{pastDue}/submissions"))
            .Single(row => row.StudentId == late.Id);
        Assert.Equal(1, lateRow.AttemptCount);
        Assert.True(lateRow.IsLate);
        Assert.Equal("Late", lateRow.SubmissionStatus);

        var gradebook = await teacherClient.GetAsync<ClassroomGradebookResponse>($"/api/classrooms/{setup.ClassroomId}/gradebook");
        foreach (var id in new[] { onTime, pastDue })
        {
            var submissions = await teacherClient.GetAsync<List<AssignmentSubmissionSummaryResponse>>($"/api/assignments/{id}/submissions");
            foreach (var submission in submissions)
            {
                var cell = gradebook.Students.Single(student => student.StudentId == submission.StudentId)
                    .Cells.Single(candidate => candidate.AssignmentId == id);
                Assert.Equal(submission.AttemptCount, cell.AttemptCount);
                Assert.Equal(submission.BestScore, cell.BestScore);
                Assert.Equal(submission.MaxScore, cell.MaxScore);
                Assert.Equal(submission.BestPassRate, cell.BestPassRate);
                Assert.Equal(submission.SubmissionStatus, cell.SubmissionStatus);
            }
        }
    }

    [Fact]
    public async Task Upcoming_ReturnsNearestUnattemptedThenUndated()
    {
        var setup = await CreateClassAsync(studentCount: 1);
        var student = setup.Students[0];
        var nearest = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id, dueAt: DateTime.UtcNow.AddDays(1)));
        var later = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id, dueAt: DateTime.UtcNow.AddDays(2)));
        var undated = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id));
        await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id, dueAt: DateTime.UtcNow.AddDays(-1)));

        foreach (var id in new[] { nearest, later, undated })
        {
            var page = await api.Client(student).GetAsync<PagingResult<AssignmentResponse>>("/api/assignments/mine?upcoming=true&pageSize=1");
            Assert.Equal(id, Assert.Single(page.Items).Id);
            await SubmitCreatedAsync(setup, student, id);
        }
    }

    [Fact]
    public async Task GetSubmissions_ListsOnlyTargetedStudents()
    {
        var setup = await CreateClassAsync(studentCount: 2);
        var (selected, other) = (setup.Students[0], setup.Students[1]);
        var assignmentId = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id
            , targetType: AssignmentTargetType.SelectedStudents
            , targetStudentIds: [selected.Id]));

        var rows = await api.Client(setup.Teacher).GetAsync<List<AssignmentSubmissionSummaryResponse>>($"/api/assignments/{assignmentId}/submissions");

        Assert.Equal(selected.Id, Assert.Single(rows).StudentId);
        Assert.DoesNotContain(rows, row => row.StudentId == other.Id);
    }

    [Fact]
    public async Task RetryAfterLostResponse_RejectsStaleAttemptCountAndShowsOnlyOwnResult()
    {
        var setup = await CreateClassAsync();
        var id = await CreateAssignmentAsync(setup);
        var student = setup.Students[0];
        var resultId = await (await SubmitAsync(setup, student, id, 0)).ShouldHaveStatus<int>(HttpStatusCode.Created);
        await (await SubmitAsync(setup, student, id, 0)).ShouldHaveStatus(HttpStatusCode.Conflict);

        var url = $"/api/assignments/{id}";
        var own = await api.Client(student).GetAsync<AssignmentResponse>(url);
        Assert.Equal(1, own.MyAttemptCount);
        Assert.Equal(resultId, own.MyLatestResultId);
        Assert.False(own.CanManage);
        var teacher = await api.Client(setup.Teacher).GetAsync<AssignmentResponse>(url);
        Assert.True(teacher.CanManage);
        Assert.Equal(0, teacher.MyAttemptCount);
        Assert.Null(teacher.MyLatestResultId);
        await (await SubmitAsync(setup, student, id, 1)).ShouldHaveStatus(HttpStatusCode.Created);
    }

    [Fact]
    public async Task MaxAttempts_AllowsUpToLimit()
    {
        var setup = await CreateClassAsync();
        var student = setup.Students[0];
        var assignmentId = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id, maxAttempts: 2));

        await SubmitCreatedAsync(setup, student, assignmentId);
        await SubmitCreatedAsync(setup, student, assignmentId);
    }

    [Fact]
    public async Task AdminCanManageAnyAssignment()
    {
        var setup = await CreateClassAsync();
        var assignmentId = await CreateAssignmentAsync(setup);
        var admin = api.Client(await api.CreateAdminAsync());

        await admin.GetJsonAsync($"/api/assignments/{assignmentId}");
        await admin.GetJsonAsync($"/api/assignments/{assignmentId}/submissions");
        await (await admin.PostAsync($"/api/assignments/{assignmentId}/close", null)).ShouldHaveStatus(HttpStatusCode.OK);
        await (await admin.DeleteAsync($"/api/assignments/{assignmentId}")).ShouldHaveStatus(HttpStatusCode.NoContent);
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task GroupChanges_RefreshOnlyCurrentTargetsAndInvalidateFormerAccess()
    {
        var setup = await CreateClassAsync(2);
        var first = setup.Students[0];
        var second = setup.Students[1];
        var groupId = await CreateGroupAsync(setup, first.Id);
        await using var member = await HubClient.ConnectAsync(api, first);
        await using var outside = await HubClient.ConnectAsync(api, second);
        var assignmentId = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id
            , targetType: AssignmentTargetType.Group
            , targetGroupId: groupId));

        var envelope = await member.NextEnvelopeAsync(WebSocketEnum.MessageContentType.AssignmentsChanged);
        Assert.Equal("AccountUpdatesHub", envelope.GetProperty("action").GetString());
        var payload = envelope.GetProperty("data").GetProperty("message");
        Assert.Equal(1, payload.GetProperty("version").GetInt32());
        Assert.Single(payload.EnumerateObject());
        await Assert.ThrowsAsync<TimeoutException>(() =>
            outside.NextAsync(WebSocketEnum.MessageContentType.AssignmentsChanged, timeoutSeconds: 1));

        await (await api.Client(setup.Teacher).PutAsJsonAsync(
            $"/api/classrooms/{setup.ClassroomId}/groups/{groupId}/members", new { studentIds = new[] { second.Id } }))
            .ShouldHaveStatus(HttpStatusCode.NoContent);
        await member.NextAsync(WebSocketEnum.MessageContentType.AccessChanged);
        await outside.NextAsync(WebSocketEnum.MessageContentType.AccessChanged);
        await api.Client(first).GetJsonAsync($"/api/assignments/{assignmentId}/take", HttpStatusCode.NotFound);
        await api.Client(second).GetAsync<AssignmentResponse>($"/api/assignments/{assignmentId}");
    }

    [Fact]
    public async Task DeleteGroup_TargetedByAnAssignment_ReturnsConflictUntilTheAssignmentIsGone()
    {
        var setup = await CreateClassAsync();
        var groupId = await CreateGroupAsync(setup, setup.Students[0].Id);
        var assignmentId = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id
            , targetType: AssignmentTargetType.Group
            , targetGroupId: groupId));
        var teacherClient = api.Client(setup.Teacher);
        var groupUrl = $"/api/classrooms/{setup.ClassroomId}/groups/{groupId}";

        await (await teacherClient.DeleteAsync(groupUrl)).ShouldHaveStatus(HttpStatusCode.Conflict);
        var assignment = await teacherClient.GetAsync<AssignmentResponse>($"/api/assignments/{assignmentId}");
        Assert.Equal("Group", assignment.TargetType);
        Assert.Equal(groupId, assignment.TargetGroupId);

        await (await teacherClient.DeleteAsync($"/api/assignments/{assignmentId}")).ShouldHaveStatus(HttpStatusCode.NoContent);
        await (await teacherClient.DeleteAsync(groupUrl)).ShouldHaveStatus(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task MaxAttempts_ExtraSubmission_ReturnsConflict()
    {
        var setup = await CreateClassAsync();
        var student = setup.Students[0];
        var assignmentId = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id, maxAttempts: 1));

        await SubmitCreatedAsync(setup, student, assignmentId);
        await (await SubmitAsync(setup, student, assignmentId)).ShouldHaveStatus(HttpStatusCode.Conflict);

        var row = Assert.Single(await api.Client(setup.Teacher)
            .GetAsync<List<AssignmentSubmissionSummaryResponse>>($"/api/assignments/{assignmentId}/submissions"));
        Assert.Equal(1, row.AttemptCount);
    }

    [Fact]
    public async Task Submit_UntargetedMember_ReturnsForbidden()
    {
        var setup = await CreateClassAsync(studentCount: 2);
        var (selected, other) = (setup.Students[0], setup.Students[1]);
        var assignmentId = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id
            , targetType: AssignmentTargetType.SelectedStudents
            , targetStudentIds: [selected.Id]));

        await (await SubmitAsync(setup, other, assignmentId)).ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Submit_StudentOutsideGroup_ReturnsForbidden()
    {
        var setup = await CreateClassAsync(studentCount: 2);
        var groupId = await CreateGroupAsync(setup, setup.Students[0].Id);
        var assignmentId = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id
            , targetType: AssignmentTargetType.Group
            , targetGroupId: groupId));

        await (await SubmitAsync(setup, setup.Students[1], assignmentId)).ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Submit_NonMemberToClosedAssignment_ReturnsForbiddenNotConflict()
    {
        var setup = await CreateClassAsync();
        var assignmentId = await CreateAssignmentAsync(setup);
        await (await api.Client(setup.Teacher).PostAsync($"/api/assignments/{assignmentId}/close", null))
            .ShouldHaveStatus(HttpStatusCode.OK);
        var outsider = await api.CreateUserAsync("student");

        await (await SubmitAsync(setup, outsider, assignmentId)).ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Submit_NonMember_ReturnsForbidden()
    {
        var setup = await CreateClassAsync();
        var assignmentId = await CreateAssignmentAsync(setup);
        var outsider = await api.CreateUserAsync("student");

        await (await SubmitAsync(setup, outsider, assignmentId)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await api.Client(outsider).GetJsonAsync($"/api/assignments/{assignmentId}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Submit_BeforeStart_ReturnsBadRequest()
    {
        var setup = await CreateClassAsync();
        var assignmentId = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id, startAt: DateTime.UtcNow.AddDays(1)));

        await (await SubmitAsync(setup, setup.Students[0], assignmentId)).ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Submit_UnknownAssignment_ReturnsNotFound()
    {
        var setup = await CreateClassAsync();

        await (await SubmitAsync(setup, setup.Students[0], 999999999)).ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ManagementRoutes_Student_ReturnForbidden()
    {
        var setup = await CreateClassAsync();
        var student = setup.Students[0];
        var assignmentId = await CreateAssignmentAsync(setup);
        var client = api.Client(student);

        await (await client.PostAsJsonAsync($"/api/classrooms/{setup.ClassroomId}/assignments", AssignmentRequest(setup.Quiz.Id)))
            .ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PutAsJsonAsync($"/api/assignments/{assignmentId}", new { title = "Hijacked" }))
            .ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PostAsync($"/api/assignments/{assignmentId}/close", null)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PostAsync($"/api/assignments/{assignmentId}/reopen", null)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.DeleteAsync($"/api/assignments/{assignmentId}")).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await client.GetJsonAsync($"/api/assignments/{assignmentId}/submissions", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task ManagementRoutes_NonOwnerTeacher_ReturnForbidden()
    {
        var setup = await CreateClassAsync();
        var assignmentId = await CreateAssignmentAsync(setup);
        var intruder = await api.CreateUserAsync("teacher", PersonaType.Teacher);
        var client = api.Client(intruder);

        await (await client.PostAsJsonAsync($"/api/classrooms/{setup.ClassroomId}/assignments", AssignmentRequest(setup.Quiz.Id)))
            .ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PutAsJsonAsync($"/api/assignments/{assignmentId}", new { title = "Hijacked" }))
            .ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PostAsync($"/api/assignments/{assignmentId}/close", null)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.PostAsync($"/api/assignments/{assignmentId}/reopen", null)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await client.DeleteAsync($"/api/assignments/{assignmentId}")).ShouldHaveStatus(HttpStatusCode.Forbidden);
        await client.GetJsonAsync($"/api/assignments/{assignmentId}/submissions", HttpStatusCode.Forbidden);
        await client.GetJsonAsync($"/api/classrooms/{setup.ClassroomId}/gradebook", HttpStatusCode.Forbidden);
        // Reads hide a classroom the caller neither owns nor belongs to.
        await client.GetJsonAsync($"/api/assignments/{assignmentId}", HttpStatusCode.NotFound);

        var assignment = await api.Client(setup.Teacher).GetAsync<AssignmentResponse>($"/api/assignments/{assignmentId}");
        Assert.Equal("Published", assignment.Status);
        Assert.NotEqual("Hijacked", assignment.Title);
    }

    [Fact]
    public async Task TakeAssignment_ShuffleQuestionsAndAnswers_ReordersDeterministicallyPerStudent()
    {
        var teacher = await api.CreateUserAsync("teacher", PersonaType.Teacher);
        var teacherClient = api.Client(teacher);
        var quizRequest = TestApi.QuizRequest(questionCount: 8, isPublic: false);
        var quizId = await (await teacherClient.PostAsJsonAsync("/api/quizzes", quizRequest))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);
        var quiz = await teacherClient.GetAsync<QuizResponse>($"/api/quizzes/{quizId}/draft");

        var classroomId = await (await teacherClient.PostAsJsonAsync("/api/classrooms", new
        {
            name = $"Class {Guid.NewGuid():N}",
            educationStage = EducationStage.UpperSecondary,
            subjectId = TestApi.SeededSubjectId,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);
        var classroom = await teacherClient.GetAsync<ClassroomResponse>($"/api/classrooms/{classroomId}");

        var studentA = await api.CreateUserAsync("student");
        var studentB = await api.CreateUserAsync("student");
        await (await api.Client(studentA).PostAsJsonAsync("/api/classrooms/join", new { joinCode = classroom.JoinCode })).ShouldHaveStatus(HttpStatusCode.OK);
        await (await api.Client(studentB).PostAsJsonAsync("/api/classrooms/join", new { joinCode = classroom.JoinCode })).ShouldHaveStatus(HttpStatusCode.OK);

        var setup = new ClassSetup(teacher, classroomId, quiz, [studentA, studentB]);
        var assignmentId = await CreateAssignmentAsync(setup, AssignmentRequest(quiz.Id, shuffleQuestions: true, shuffleAnswers: true));

        var firstLoadA = await api.Client(studentA).GetAsync<TakeQuizResponse>($"/api/assignments/{assignmentId}/take");
        var secondLoadA = await api.Client(studentA).GetAsync<TakeQuizResponse>($"/api/assignments/{assignmentId}/take");
        var loadB = await api.Client(studentB).GetAsync<TakeQuizResponse>($"/api/assignments/{assignmentId}/take");
        var authored = await api.Client(teacher).GetAsync<TakeQuizResponse>($"/api/quizzes/{quiz.Id}");

        Assert.Equal(firstLoadA.Questions.Select(q => q.Id), secondLoadA.Questions.Select(q => q.Id));
        Assert.NotEqual(authored.Questions.Select(q => q.Id), firstLoadA.Questions.Select(q => q.Id));
        Assert.NotEqual(firstLoadA.Questions.Select(q => q.Id), loadB.Questions.Select(q => q.Id));

        var resultId = await SubmitCreatedAsync(setup, studentA, assignmentId);
        var review = await api.Client(studentA).GetAsync<QuizMate.Contracts.Results.Responses.ResultResponse>($"/api/results/{resultId}");
        Assert.True(review.AttemptOrderKnown);
        Assert.Equal(firstLoadA.Questions.Select(q => q.Id), review.Quiz.Questions.Select(q => q.Id));
    }

    [Fact]
    public async Task TakeAssignment_ShuffleDisabled_PreservesAuthoredOrder()
    {
        var setup = await CreateClassAsync(studentCount: 1);
        var assignmentId = await CreateAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id, shuffleQuestions: false, shuffleAnswers: false));

        var take = await api.Client(setup.Students[0]).GetAsync<TakeQuizResponse>($"/api/assignments/{assignmentId}/take");
        var solo = await api.Client(setup.Teacher).GetAsync<TakeQuizResponse>($"/api/quizzes/{setup.Quiz.Id}");

        Assert.Equal(solo.Questions.Select(q => q.Id), take.Questions.Select(q => q.Id));
    }

    [Fact]
    public async Task TakeAssignment_ClosedOrUntargeted_ReturnsConflictOrNotFound()
    {
        var setup = await CreateClassAsync(studentCount: 2);
        var assignmentId = await CreateAssignmentAsync(setup, AssignmentRequest(
            setup.Quiz.Id,
            targetType: AssignmentTargetType.SelectedStudents,
            targetStudentIds: [setup.Students[0].Id]));

        await api.Client(setup.Students[1]).GetJsonAsync($"/api/assignments/{assignmentId}/take", HttpStatusCode.NotFound);

        await (await api.Client(setup.Teacher).PostAsync($"/api/assignments/{assignmentId}/close", null))
            .ShouldHaveStatus(HttpStatusCode.OK);
        await api.Client(setup.Students[0]).GetJsonAsync($"/api/assignments/{assignmentId}/take", HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Routes_Anonymous_ReturnUnauthorized()
    {
        var setup = await CreateClassAsync();
        var assignmentId = await CreateAssignmentAsync(setup);
        var client = api.Client();

        await client.GetJsonAsync("/api/assignments/mine", HttpStatusCode.Unauthorized);
        await client.GetJsonAsync($"/api/assignments/{assignmentId}", HttpStatusCode.Unauthorized);
        await (await client.PostAsync($"/api/assignments/{assignmentId}/close", null)).ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task ManagementRoutes_UnknownAssignment_ReturnNotFound()
    {
        var setup = await CreateClassAsync();
        var client = api.Client(setup.Teacher);
        const string url = "/api/assignments/999999999";

        await client.GetJsonAsync(url, HttpStatusCode.NotFound);
        await (await client.PutAsJsonAsync(url, new { title = "Missing" })).ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await client.PostAsync($"{url}/close", null)).ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await client.PostAsync($"{url}/reopen", null)).ShouldHaveStatus(HttpStatusCode.NotFound);
        await (await client.DeleteAsync(url)).ShouldHaveStatus(HttpStatusCode.NotFound);
        await client.GetJsonAsync($"{url}/submissions", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Create_InArchivedClassroom_ReturnsBadRequest()
    {
        var setup = await CreateClassAsync();
        await (await api.Client(setup.Teacher).PostAsync($"/api/classrooms/{setup.ClassroomId}/archive", null))
            .ShouldHaveStatus(HttpStatusCode.OK);

        await (await PostAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id))).ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Create_QuizTeacherCannotRead_ReturnsNotFound()
    {
        var setup = await CreateClassAsync();
        var stranger = await api.CreateUserAsync("owner");
        var privateQuiz = await api.CreateQuizAsync(stranger, isPublic: false);

        await (await PostAssignmentAsync(setup, AssignmentRequest(privateQuiz.Id))).ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Create_GroupFromAnotherClassroom_ReturnsNotFound()
    {
        var setup = await CreateClassAsync();
        var otherClassroomId = await (await api.Client(setup.Teacher).PostAsJsonAsync("/api/classrooms", new
        {
            name = $"Other {Guid.NewGuid():N}",
            educationStage = EducationStage.UpperSecondary,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);
        var foreignGroupId = await (await api.Client(setup.Teacher).PostAsJsonAsync($"/api/classrooms/{otherClassroomId}/groups", new
        {
            name = "Foreign",
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        await (await PostAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id
                , targetType: AssignmentTargetType.Group
                , targetGroupId: foreignGroupId)))
            .ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    #endregion

    #region Validation

    [Fact]
    public async Task Create_UnpublishedQuiz_ReturnsBadRequest()
    {
        var setup = await CreateClassAsync();
        var draft = await (await api.Client(setup.Teacher).PostAsJsonAsync("/api/quizzes/drafts", new SaveQuizDraftRequest
        {
            Title = $"Draft {Guid.NewGuid():N}"[..20],
            SubjectId = TestApi.SeededSubjectId,
            IsPublic = false,
            Difficulty = "Beginner",
            PassingScore = 50,
            Questions = [],
        })).ShouldHaveStatus<SaveQuizDraftResponse>(HttpStatusCode.OK);
        Assert.Equal("Draft", draft.Status);

        await (await PostAssignmentAsync(setup, AssignmentRequest(draft.Id))).ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Create_EmptyTitle_ReturnsBadRequest()
    {
        var setup = await CreateClassAsync();

        await (await PostAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id, title: ""))).ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Create_ZeroMaxAttempts_ReturnsBadRequest()
    {
        var setup = await CreateClassAsync();

        await (await PostAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id, maxAttempts: 0))).ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Create_DueBeforeStart_ReturnsBadRequest()
    {
        var setup = await CreateClassAsync();
        var startAt = DateTime.UtcNow.AddDays(2);

        await (await PostAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id, startAt: startAt, dueAt: startAt.AddHours(-1))))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Create_GroupTargetWithoutGroup_ReturnsBadRequest()
    {
        var setup = await CreateClassAsync();

        await (await PostAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id, targetType: AssignmentTargetType.Group)))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Create_SelectedStudentsInvalid_ReturnsBadRequest()
    {
        var setup = await CreateClassAsync();
        var outsider = await api.CreateUserAsync("student");

        await (await PostAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id, targetType: AssignmentTargetType.SelectedStudents)))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);
        await (await PostAssignmentAsync(setup, AssignmentRequest(setup.Quiz.Id
                , targetType: AssignmentTargetType.SelectedStudents
                , targetStudentIds: [setup.Students[0].Id, outsider.Id])))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Update_InvalidRequest_ReturnsBadRequest()
    {
        var setup = await CreateClassAsync();
        var assignmentId = await CreateAssignmentAsync(setup);
        var client = api.Client(setup.Teacher);
        var url = $"/api/assignments/{assignmentId}";
        var startAt = DateTime.UtcNow.AddDays(1);

        await (await client.PutAsJsonAsync(url, new { title = "" })).ShouldHaveStatus(HttpStatusCode.BadRequest);
        await (await client.PutAsJsonAsync(url, new { title = "Bad dates", startAt, dueAt = startAt.AddHours(-1) }))
            .ShouldHaveStatus(HttpStatusCode.BadRequest);
        await (await client.PutAsJsonAsync(url, new
        {
            title = "No one selected",
            targetType = AssignmentTargetType.SelectedStudents,
            targetStudentIds = Array.Empty<int>(),
        })).ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Submit_QuizNotMatchingAssignment_ReturnsBadRequest()
    {
        var setup = await CreateClassAsync();
        var assignmentId = await CreateAssignmentAsync(setup);
        var otherQuiz = await api.CreateQuizAsync(setup.Teacher);

        await (await api.Client(setup.Students[0]).PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = otherQuiz.Id,
            AssignmentId = assignmentId,
            TimeTaken = 30,
            ResultAnswers = [],
        })).ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task CreateAndUpdate_OffsetDateTimes_PersistsAsUtc()
    {
        var setup = await CreateClassAsync();
        var client = api.Client(setup.Teacher);

        var createJson = $$"""
            {
                "quizId": {{setup.Quiz.Id}},
                "title": "Offset dates",
                "instructions": "Check UTC normalization.",
                "targetType": {{(int)AssignmentTargetType.WholeClass}},
                "mode": {{(int)AssignmentMode.Practice}},
                "startAt": "2026-12-20T08:00:00+07:00",
                "dueAt": "2026-12-25T12:00:00+00:00",
                "showCorrectAnswersAfterDue": true
            }
            """;
        var assignmentId = await (await client.PostAsync($"/api/classrooms/{setup.ClassroomId}/assignments",
                new StringContent(createJson, System.Text.Encoding.UTF8, "application/json")))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);

        var created = await client.GetAsync<AssignmentResponse>($"/api/assignments/{assignmentId}");
        Assert.Equal(new DateTime(2026, 12, 20, 1, 0, 0, DateTimeKind.Utc), created.StartAt);
        Assert.Equal(new DateTime(2026, 12, 25, 12, 0, 0, DateTimeKind.Utc), created.DueAt);

        var updateJson = $$"""
            {
                "title": "Offset dates updated",
                "instructions": "Check UTC normalization.",
                "targetType": {{(int)AssignmentTargetType.WholeClass}},
                "mode": {{(int)AssignmentMode.Practice}},
                "startAt": "2026-12-20T08:00:00+07:00",
                "dueAt": "2026-12-26T19:00:00+07:00",
                "showCorrectAnswersAfterDue": true
            }
            """;
        var updatedId = await (await client.PutAsync($"/api/assignments/{assignmentId}",
                new StringContent(updateJson, System.Text.Encoding.UTF8, "application/json")))
            .ShouldHaveStatus<int>(HttpStatusCode.OK);
        Assert.Equal(assignmentId, updatedId);

        var updated = await client.GetAsync<AssignmentResponse>($"/api/assignments/{assignmentId}");
        Assert.Equal(new DateTime(2026, 12, 26, 12, 0, 0, DateTimeKind.Utc), updated.DueAt);
    }

    #endregion
}
