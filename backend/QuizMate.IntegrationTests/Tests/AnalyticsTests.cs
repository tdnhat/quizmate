using System.Net;
using System.Net.Http.Json;
using System.Linq.Expressions;
using System.Text.Json;
using Hangfire;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Analytics.Jobs;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;
using QuizMate.Contracts.Assignments.Responses;
using QuizMate.Contracts.Classrooms.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.QuestionBank.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Email.Entities;
using QuizMate.Domain.Enums;
using QuizMate.Infrastructure.Data;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

/// <summary>
/// Topic mastery, mistake notebook, smart practice, class heatmap, remedial assignments, parent dashboard and weekly digests.
/// Mastery and mistakes are written by Hangfire jobs after commit: the shared host runs without Hangfire, so results that must
/// feed analytics are submitted through a worker host and reads poll until the job has run.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class AnalyticsTests(QuizMateApiFactory api) : IAsyncDisposable
{
    private WebApplicationFactory<Program>? _worker;

    public async ValueTask DisposeAsync()
    {
        if (_worker != null)
        {
            await _worker.DisposeAsync();
        }
    }

    #region Helpers

    /// <summary>A host with the Hangfire client and one worker, sharing the collection's database and Redis.</summary>
    private WebApplicationFactory<Program> Worker => _worker ??= api.WithWebHostBuilder(builder =>
    {
        builder.UseSetting("BackgroundJobs:Enabled", "true");
        builder.UseSetting("BackgroundJobs:WorkerCount", "1");
        builder.UseSetting("Database:MigrateOnStartup", "false");
    });

    /// <summary>A published quiz whose questions inherit the seeded topic through the quiz's primary topic.</summary>
    private async Task<QuizResponse> CreateTopicQuizAsync(TestUser owner, int questionCount = 2, bool isPublic = true)
    {
        var request = JsonSerializer.SerializeToNode(TestApi.QuizRequest(questionCount: questionCount, isPublic: isPublic))!.AsObject();
        request["primaryTopicId"] = TestApi.SeededTopicId;
        var client = api.Client(owner);
        var quizId = await (await client.PostAsJsonAsync("/api/quizzes", request)).ShouldHaveStatus<int>(HttpStatusCode.Created);
        return await client.GetAsync<QuizResponse>($"/api/quizzes/{quizId}/draft");
    }

    private async Task SubmitAsync(TestUser taker, QuizResponse quiz, bool correct, ResultSource source = ResultSource.Solo)
    {
        var questions = await api.GetPublishedQuestionsAsync(quiz);
        var request = new SubmitResultRequest
        {
            QuizId = quiz.Id,
            Source = source,
            TimeTaken = 30,
            ResultAnswers = questions.Select(question => new SubmitResultAnswerRequest
            {
                QuestionId = question.Id,
                AnswerId = question.Answers.First(answer => answer.IsCorrect == correct).Id,
            }).ToList(),
        };
        await (await Worker.Client(taker).PostAsJsonAsync("/api/results", request)).ShouldHaveStatus(HttpStatusCode.Created);
    }

    private async Task CreateBankItemsAsync(TestUser teacher, int count, int? subjectId = null, int? topicId = null)
    {
        for (var index = 0; index < count; index++)
        {
            var response = await api.Client(teacher).PostAsJsonAsync("/api/question-bank", new CreateQuestionBankItemRequest
            {
                SubjectId = subjectId ?? TestApi.SeededSubjectId,
                TopicId = topicId ?? TestApi.SeededTopicId,
                IsPublic = true,
                QuestionType = QuestionType.SingleChoice,
                CognitiveLevel = CognitiveLevel.Apply,
                Text = $"Bank question {Guid.NewGuid():N}?",
                Answers =
                [
                    new QuestionBankAnswerRequest { Text = "Right", IsCorrect = true },
                    new QuestionBankAnswerRequest { Text = "Wrong", IsCorrect = false },
                ],
            });
            await response.ShouldHaveStatus(HttpStatusCode.Created);
        }
    }

    private async Task<T> WaitForAsync<T>(Func<Task<T>> read, Func<T, bool> done, string what)
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(15));
        while (true)
        {
            var value = await read();
            if (done(value))
            {
                return value;
            }

            if (timeout.IsCancellationRequested)
            {
                throw new TimeoutException($"Timed out waiting for {what}. {DescribeFailedAnalyticsJobs()}");
            }

            await Task.Delay(TimeSpan.FromMilliseconds(100));
        }
    }

    /// <summary>Hangfire retries failed jobs, so a timeout reports the latest analytics job failure instead of hiding it.</summary>
    private string DescribeFailedAnalyticsJobs()
    {
        var monitoring = Worker.Services.GetRequiredService<JobStorage>().GetMonitoringApi();
        var analytics = monitoring.FailedJobs(0, 50)
            .Where(entry => entry.Value.Job?.Type.Namespace == typeof(UpdateStudentAnalyticsFromResultJob).Namespace)
            .Select(entry => $"{entry.Value.Job!.Type.Name}: {entry.Value.ExceptionMessage}")
            .ToList();
        return analytics.Count == 0
            ? "No failed analytics job."
            : "Failed analytics jobs: " + string.Join(" | ", analytics.Take(3));
    }

    private Task<StudentSkillMapResponse> WaitForMasteryAsync(TestUser student) =>
        WaitForAsync(() => api.Client(student).GetAsync<StudentSkillMapResponse>(
                $"/api/analytics/skill-map/mine?subjectId={TestApi.SeededSubjectId}"),
            map => map.Items.Any(item => item.TopicId == TestApi.SeededTopicId),
            "topic mastery");

    private async Task<(int ClassroomId, string JoinCode)> CreateClassroomAsync(TestUser teacher)
    {
        var client = api.Client(teacher);
        var classroomId = await (await client.PostAsJsonAsync("/api/classrooms", new
        {
            name = $"Class {Guid.NewGuid():N}"[..16],
            educationStage = EducationStage.UpperSecondary,
            subjectId = TestApi.SeededSubjectId,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);
        var classroom = await client.GetAsync<ClassroomResponse>($"/api/classrooms/{classroomId}");
        return (classroomId, classroom.JoinCode);
    }

    private async Task JoinClassroomAsync(TestUser student, string joinCode) =>
        await (await api.Client(student).PostAsJsonAsync("/api/classrooms/join", new { joinCode }))
            .ShouldHaveStatus(HttpStatusCode.OK);

    private async Task LinkParentAsync(TestUser parent, TestUser student)
    {
        var invite = await (await api.Client(parent).PostAsync("/api/family/invite-codes", null))
            .ShouldHaveStatus<FamilyInviteResponse>(HttpStatusCode.OK);
        await (await api.Client(student).PostAsJsonAsync("/api/family/links/accept", new { inviteCode = invite.InviteCode }))
            .ShouldHaveStatus(HttpStatusCode.OK);
    }

    #endregion

    #region Happy cases

    [Fact]
    public async Task ResultJobs_OutOfOrderAndRetried_ApplyEachAttemptOnce()
    {
        var student = await api.CreateUserAsync("student");
        var quiz = await CreateTopicQuizAsync(await api.CreateUserAsync(), questionCount: 1);
        var question = Assert.Single(await api.GetPublishedQuestionsAsync(quiz));
        var client = api.Client(student);
        async Task<int> SubmitWithoutWorkerAsync(bool correct) =>
            await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
            {
                QuizId = quiz.Id,
                TimeTaken = 30,
                ResultAnswers =
                [
                    new SubmitResultAnswerRequest
                    {
                        QuestionId = question.Id,
                        AnswerId = question.Answers.First(answer => answer.IsCorrect == correct).Id,
                    },
                ],
            })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        var first = await SubmitWithoutWorkerAsync(false);
        var second = await SubmitWithoutWorkerAsync(true);
        var pending = await client.GetAsync<StudentSkillMapResponse>("/api/analytics/skill-map/mine");
        Assert.True(pending.HasAttempts);
        Assert.True(pending.HasPendingAnalytics);
        foreach (var id in new[] { second, first, second })
        {
            using var scope = api.Services.CreateScope();
            await scope.ServiceProvider.GetRequiredService<UpdateStudentAnalyticsFromResultJob>()
                .ExecuteResultAsync(id, student.Id, CancellationToken.None);
        }

        var map = await client.GetAsync<StudentSkillMapResponse>($"/api/analytics/skill-map/mine?subjectId={TestApi.SeededSubjectId}");
        Assert.True(map.HasAttempts);
        Assert.False(map.HasPendingAnalytics);
        var item = Assert.Single(map.Items);
        Assert.Equal(2, item.TotalAttempted);
        Assert.Equal(1, item.TotalCorrect);
        Assert.Equal(31.5m, item.MasteryScore);
    }

    [Fact]
    public async Task Progress_counts_distinct_quizzes_once_per_day_and_caps_xp()
    {
        var owner = await api.CreateUserAsync("teacher", PersonaType.Teacher);
        var student = await api.CreateUserAsync("student");
        const string url = "/api/analytics/progress/mine";
        var client = api.Client(student);
        Assert.Equal(HttpStatusCode.Forbidden, (await api.Client(owner).GetAsync(url)).StatusCode);
        Assert.Equal(0, (await client.GetAsync<LearningProgressResponse>(url)).TotalXp);
        for (var i = 0; i < 6; i++)
        {
            var quiz = await CreateTopicQuizAsync(owner, questionCount: 2);
            await SubmitAsync(student, quiz, correct: false);
            if (i == 0) await SubmitAsync(student, quiz, correct: true);
        }
        var progress = await client.GetAsync<LearningProgressResponse>(url);
        Assert.Equal(6, progress.QuizzesToday);
        Assert.Equal(50, progress.TotalXp);
        Assert.Equal(1, progress.StreakDays);
        Assert.Equal(17, progress.ResetsAt.UtcDateTime.Hour);
    }

    [Fact]
    public async Task Progress_splits_the_same_quiz_at_Vietnam_midnight_and_keeps_yesterdays_streak()
    {
        var owner = await api.CreateUserAsync("teacher", PersonaType.Teacher);
        var student = await api.CreateUserAsync("student");
        var quiz = await CreateTopicQuizAsync(owner, questionCount: 2);
        var client = api.Client(student);
        const string url = "/api/analytics/progress/mine";
        var reset = (await client.GetAsync<LearningProgressResponse>(url)).ResetsAt.UtcDateTime;
        var midnight = reset.AddDays(-2);
        using var scope = api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        foreach (var time in new[] { midnight.AddSeconds(-1), midnight })
        {
            await SubmitAsync(student, quiz, correct: true);
            var last = await db.Results.Where(r => r.UserId == student.Id).MaxAsync(r => r.Id);
            await db.Results.Where(r => r.Id == last)
                .ExecuteUpdateAsync(update => update.SetProperty(r => r.AttemptedAt, time));
        }
        var progress = await client.GetAsync<LearningProgressResponse>(url);
        Assert.Equal(0, progress.QuizzesToday);
        Assert.Equal(20, progress.TotalXp);
        Assert.Equal(2, progress.StreakDays);
        await SubmitAsync(student, quiz, correct: true);
        progress = await client.GetAsync<LearningProgressResponse>(url);
        Assert.Equal(30, progress.TotalXp);
        Assert.Equal(3, progress.StreakDays);
    }

    [Fact]
    public async Task Notebook_practice_resolves_only_the_owned_question_once_without_an_official_attempt()
    {
        var student = await api.CreateUserAsync("student");
        var quiz = await CreateTopicQuizAsync(await api.CreateUserAsync());
        await SubmitAsync(student, quiz, correct: false);
        var client = Worker.Client(student);
        const string path = "/api/analytics/mistakes/mine?includeResolved=true";
        var page = await WaitForAsync(() => client.GetAsync<PagingResult<MistakeEntryResponse>>(path),
            data => data.TotalCount == 2, "practice questions");
        var entry = page.Items[0];
        Assert.NotNull(entry.PracticeQuestion);
        var question = (await api.GetPublishedQuestionsAsync(quiz)).Single(q => q.Id == entry.QuestionId);
        var request = new CheckMistakeRequest
        {
            EntryId = entry.Id,
            WrongCount = entry.WrongCount,
            Answer = new() { QuestionId = question.Id, AnswerId = question.Answers.First(a => a.IsCorrect).Id }
        };
        const string check = "/api/analytics/mistakes/check";
        var other = Worker.Client(await api.CreateUserAsync("other"));
        Assert.Equal(HttpStatusCode.NotFound, (await other.PostAsJsonAsync(check, request)).StatusCode);
        for (var i = 0; i < 2; i++)
            Assert.True(await (await client.PostAsJsonAsync(check, request)).ShouldHaveStatus<bool>(HttpStatusCode.OK));

        var updated = await WaitForAsync(() => client.GetAsync<PagingResult<MistakeEntryResponse>>(path),
            data => data.Items.Any(item => item.IsResolved), "practice resolution");
        Assert.Equal(entry.Id, Assert.Single(updated.Items, item => item.IsResolved).Id);
        var results = await client.GetAsync<PagingResult<QuizMate.Contracts.Results.Responses.ResultSummaryResponse>>("/api/results/mine");
        Assert.Equal(1, results.TotalCount);
        Assert.Equal(0m, results.Items[0].Score);
    }

    [Fact]
    public async Task WrongThenCorrectAttempt_TracksMasteryAndResolvesMistakes()
    {
        var owner = await api.CreateUserAsync();
        var student = await api.CreateUserAsync("student");
        var quiz = await CreateTopicQuizAsync(owner, questionCount: 2);
        var client = api.Client(student);

        await SubmitAsync(student, quiz, correct: false);

        var map = await WaitForMasteryAsync(student);
        var item = Assert.Single(map.Items);
        Assert.Equal(2, item.TotalAttempted);
        Assert.Equal(0, item.TotalCorrect);
        Assert.Equal(0m, item.MasteryScore);
        Assert.Contains(map.Weaknesses, weakness => weakness.TopicId == TestApi.SeededTopicId);

        var mistakes = await WaitForAsync(() => client.GetAsync<PagingResult<MistakeEntryResponse>>("/api/analytics/mistakes/mine"),
            page => page.TotalCount == 2, "two mistakes");
        Assert.All(mistakes.Items, mistake =>
        {
            Assert.False(mistake.IsResolved);
            Assert.Equal(TestApi.SeededTopicId, mistake.TopicId);
            Assert.StartsWith("Question", mistake.QuestionText);
        });

        await SubmitAsync(student, quiz, correct: true);

        await WaitForAsync(() => client.GetAsync<PagingResult<MistakeEntryResponse>>("/api/analytics/mistakes/mine"),
            page => page.TotalCount == 0, "mistakes resolved");
        var all = await client.GetAsync<PagingResult<MistakeEntryResponse>>("/api/analytics/mistakes/mine?includeResolved=true");
        Assert.Equal(2, all.TotalCount);
        Assert.All(all.Items, mistake => Assert.True(mistake.IsResolved));

        var updated = await client.GetAsync<StudentSkillMapResponse>($"/api/analytics/skill-map/mine?subjectId={TestApi.SeededSubjectId}");
        Assert.Equal(4, Assert.Single(updated.Items).TotalAttempted);
        Assert.True(updated.OverallMastery > 0m);
    }

    [Fact]
    public async Task ExamMistakes_StayOutOfTheNotebookUntilTheExamRevealsItsAnswers()
    {
        var teacher = await api.CreateUserAsync("teacher", PersonaType.Teacher);
        var student = await api.CreateUserAsync("student");
        var quiz = await CreateTopicQuizAsync(teacher, questionCount: 2, isPublic: false);
        var (classroomId, joinCode) = await CreateClassroomAsync(teacher);
        await JoinClassroomAsync(student, joinCode);
        var assignmentId = await (await api.Client(teacher).PostAsJsonAsync($"/api/classrooms/{classroomId}/assignments", new
        {
            quizId = quiz.Id,
            title = "Exam",
            mode = AssignmentMode.Exam,
            dueAt = DateTime.UtcNow.AddDays(1),
            showCorrectAnswersAfterDue = true,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        var questions = await api.GetPublishedQuestionsAsync(quiz);
        await (await Worker.Client(student).PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            AssignmentId = assignmentId,
            TimeTaken = 30,
            ResultAnswers = questions.Select(question => new SubmitResultAnswerRequest
            {
                QuestionId = question.Id,
                AnswerId = question.Answers.First(answer => !answer.IsCorrect).Id,
            }).ToList(),
        })).ShouldHaveStatus(HttpStatusCode.Created);

        // The job writes mastery and mistakes in one save, so once mastery shows, the mistakes are stored.
        await WaitForMasteryAsync(student);
        var client = api.Client(student);
        Assert.Equal(0, (await client.GetAsync<PagingResult<MistakeEntryResponse>>("/api/analytics/mistakes/mine")).TotalCount);

        await (await api.Client(teacher).PostAsync($"/api/assignments/{assignmentId}/close", null))
            .ShouldHaveStatus(HttpStatusCode.OK);

        var released = await client.GetAsync<PagingResult<MistakeEntryResponse>>("/api/analytics/mistakes/mine");
        Assert.Equal(2, released.TotalCount);
        Assert.All(released.Items, entry =>
        {
            Assert.False(entry.CanOpenQuiz);
            Assert.True(entry.ReviewResultId > 0);
        });
    }

    [Fact]
    public async Task SmartPractice_WithMistakes_BuildsPrivatePublishedQuizThatCanBeSubmitted()
    {
        var owner = await api.CreateUserAsync();
        var teacher = await api.CreateUserAsync("teacher", PersonaType.Teacher);
        var student = await api.CreateUserAsync("student");
        var quiz = await CreateTopicQuizAsync(owner, questionCount: 2);
        await CreateBankItemsAsync(teacher, 3);
        await SubmitAsync(student, quiz, correct: false);
        await WaitForAsync(() => api.Client(student).GetAsync<PagingResult<MistakeEntryResponse>>("/api/analytics/mistakes/mine"),
            page => page.TotalCount == 2, "two mistakes");

        var practice = await (await api.Client(student).PostAsJsonAsync("/api/analytics/smart-practice", new CreateSmartPracticeRequest
        {
            SubjectId = TestApi.SeededSubjectId,
            QuestionCount = 4,
        })).ShouldHaveStatus<SmartPracticeResponse>(HttpStatusCode.OK);

        Assert.Equal(4, practice.QuestionCount);
        Assert.Equal(2, practice.FromMistakesCount);
        Assert.Equal(2, practice.FromQuestionBankCount);
        Assert.Contains(TestApi.SeededTopicId, practice.FocusTopicIds);
        Assert.True(practice.PublishedId > 0);

        // The practice quiz is private to the student.
        await api.Client().GetJsonAsync($"/api/quizzes/{practice.QuizId}", HttpStatusCode.NotFound);
        var practiceQuiz = await api.Client(student).GetAsync<QuizResponse>($"/api/quizzes/{practice.QuizId}/draft");
        Assert.False(practiceQuiz.IsPublic);
        Assert.Equal(practice.PublishedId, practiceQuiz.PublishedId);

        await SubmitAsync(student, practiceQuiz, correct: true, ResultSource.SmartPractice);
    }

    [Fact]
    public async Task Heatmap_AndRemedialAssignment_TargetOnlyStudentsBelowThreshold()
    {
        var teacher = await api.CreateUserAsync("teacher", PersonaType.Teacher);
        var weak = await api.CreateUserAsync("weak");
        var strong = await api.CreateUserAsync("strong");
        var (classroomId, joinCode) = await CreateClassroomAsync(teacher);
        await JoinClassroomAsync(weak, joinCode);
        await JoinClassroomAsync(strong, joinCode);
        var quiz = await CreateTopicQuizAsync(teacher, questionCount: 2);
        await CreateBankItemsAsync(teacher, 2);

        await SubmitAsync(weak, quiz, correct: false);
        await SubmitAsync(strong, quiz, correct: true);

        var heatmap = await WaitForAsync(
            () => api.Client(teacher).GetAsync<ClassKnowledgeHeatmapResponse>($"/api/classrooms/{classroomId}/heatmap"),
            map => map.Students.Count == 2 && map.Students.All(row => row.Cells.Any(cell => cell.MasteryScore != null)),
            "mastery for both students");
        var topic = Assert.Single(heatmap.Topics);
        Assert.Equal(TestApi.SeededTopicId, topic.TopicId);
        var weakCell = heatmap.Students.Single(row => row.StudentId == weak.Id).Cells.Single();
        var strongCell = heatmap.Students.Single(row => row.StudentId == strong.Id).Cells.Single();
        Assert.Equal(0m, weakCell.MasteryScore);
        Assert.True(strongCell.MasteryScore > 60m);
        Assert.Equal(2, weakCell.TotalAttempted);

        var response = await api.Client(teacher).PostAsJsonAsync($"/api/classrooms/{classroomId}/remedial-assignments",
            new CreateRemedialAssignmentRequest { TopicId = TestApi.SeededTopicId, MasteryThreshold = 60m, QuestionCount = 2 });
        var remedial = await response.ShouldHaveStatus<RemedialAssignmentResponse>(HttpStatusCode.Created);

        Assert.Equal(new[] { weak.Id }, remedial.TargetedStudentIds);
        Assert.Equal(2, remedial.QuestionCount);
        Assert.Equal($"/api/assignments/{remedial.AssignmentId}", response.Headers.Location?.AbsolutePath);
        var weakAssignments = await api.Client(weak).GetAsync<PagingResult<AssignmentResponse>>("/api/assignments/mine");
        Assert.Contains(weakAssignments.Items, assignment => assignment.Id == remedial.AssignmentId);
        var strongAssignments = await api.Client(strong).GetAsync<PagingResult<AssignmentResponse>>("/api/assignments/mine");
        Assert.DoesNotContain(strongAssignments.Items, assignment => assignment.Id == remedial.AssignmentId);
    }

    [Fact]
    public async Task ParentDashboard_AndWeeklyDigest_ShowLinkedChildProgress()
    {
        var owner = await api.CreateUserAsync();
        var parent = await api.CreateUserAsync("parent", PersonaType.Parent);
        var student = await api.CreateUserAsync("child");
        await LinkParentAsync(parent, student);
        var quiz = await CreateTopicQuizAsync(owner, questionCount: 2);
        await SubmitAsync(student, quiz, correct: false);
        await WaitForMasteryAsync(student);

        var dashboard = await api.Client(parent).GetAsync<ParentChildDashboardResponse>(
            $"/api/analytics/children/{student.Id}/dashboard");

        Assert.Equal(student.Id, dashboard.StudentId);
        Assert.Equal(1, dashboard.QuizzesCompletedLast7Days);
        Assert.Equal(30, dashboard.StudySecondsLast7Days);
        Assert.Equal(0m, dashboard.AveragePassRateLast7Days);
        Assert.Contains(dashboard.SkillMap.Items, item => item.TopicId == TestApi.SeededTopicId);

        await using var subscriber = await HubClient.ConnectAsync(api, parent);
        using (var scope = api.Services.CreateScope())
        {
            await scope.ServiceProvider.GetRequiredService<GenerateParentWeeklyDigestsJob>().ExecuteAsync(CancellationToken.None);
        }

        var parentClient = api.Client(parent);
        var digests = await parentClient.GetAsync<PagingResult<ParentWeeklyDigestResponse>>(
            $"/api/analytics/weekly-digests/mine?studentId={student.Id}&unreadOnly=true");
        var digest = Assert.Single(digests.Items);
        Assert.Equal(student.Id, digest.StudentId);
        Assert.False(digest.IsRead);
        Assert.Contains("weakTopics", digest.SummaryJson);
        var hint = await subscriber.NextAsync(WebSocketEnum.MessageContentType.WeeklyDigestReady);
        Assert.Equal(1, hint.GetProperty("version").GetInt32());
        Assert.Single(hint.EnumerateObject());
        var path = $"/api/analytics/weekly-digests/mine?digestId={digest.Id}";
        Assert.Equal(digest.Id, Assert.Single((await parentClient.GetAsync<PagingResult<ParentWeeklyDigestResponse>>(path)).Items).Id);
        var other = await api.CreateUserAsync("other", PersonaType.Parent);
        Assert.Empty((await api.Client(other).GetAsync<PagingResult<ParentWeeklyDigestResponse>>(path)).Items);

        using (var repeat = api.Services.CreateScope())
        {
            await repeat.ServiceProvider.GetRequiredService<GenerateParentWeeklyDigestsJob>().ExecuteAsync(CancellationToken.None);
        }
        Assert.Equal(digest.Id, Assert.Single((await parentClient.GetAsync<PagingResult<ParentWeeklyDigestResponse>>(
            "/api/analytics/weekly-digests/mine")).Items).Id);
        api.Emails.FailNext($"weekly-digest-{digest.Id}", 1);
        using (var failed = api.Services.CreateScope())
        {
            var delivery = failed.ServiceProvider.GetRequiredService<SendWeeklyDigestJob>();
            await Assert.ThrowsAsync<InvalidOperationException>(() => delivery.ExecuteAsync(digest.Id, CancellationToken.None));
        }
        Assert.Single((await parentClient.GetAsync<PagingResult<ParentWeeklyDigestResponse>>(path)).Items);
        for (var attempt = 0; attempt < 2; attempt++)
        {
            using var scope = api.Services.CreateScope();
            await scope.ServiceProvider.GetRequiredService<SendWeeklyDigestJob>().ExecuteAsync(digest.Id, CancellationToken.None);
        }
        var email = Assert.Single(api.Emails.Sent, e => e.IdempotencyKey == $"weekly-digest-{digest.Id}");
        Assert.Equal(parent.Email, email.To);
        Assert.Contains($"/family?digestId={digest.Id}", email.PlainTextBody);
        Assert.DoesNotContain(digest.SummaryJson, email.HtmlBody);

        await (await parentClient.PostAsync($"/api/analytics/weekly-digests/{digest.Id}/read", null))
            .ShouldHaveStatus(HttpStatusCode.NoContent);
        var unread = await parentClient.GetAsync<PagingResult<ParentWeeklyDigestResponse>>(
            $"/api/analytics/weekly-digests/mine?studentId={student.Id}&unreadOnly=true");
        Assert.Empty(unread.Items);

        var children = await parentClient.GetAsync<List<LinkedChildResponse>>("/api/family/children");
        var link = Assert.Single(children);
        await (await parentClient.DeleteAsync($"/api/family/links/{link.LinkId}")).ShouldHaveStatus(HttpStatusCode.NoContent);
        var afterRevoke = await parentClient.GetAsync<PagingResult<ParentWeeklyDigestResponse>>("/api/analytics/weekly-digests/mine");
        Assert.Empty(afterRevoke.Items);
        await (await parentClient.PostAsync($"/api/analytics/weekly-digests/{digest.Id}/read", null))
            .ShouldHaveStatus(HttpStatusCode.NotFound);
        await parentClient.GetJsonAsync($"/api/analytics/children/{student.Id}/dashboard", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task WeeklyDigests_ManyLinks_RunInPagesAndEmailOnlyActiveUndeliveredDigests()
    {
        var parent = await api.CreateUserAsync("parent", PersonaType.Parent);
        var activeChild = await api.CreateUserAsync("child");
        await LinkParentAsync(parent, activeChild);
        var quiz = await CreateTopicQuizAsync(await api.CreateUserAsync(), questionCount: 1);
        var question = Assert.Single(await api.GetPublishedQuestionsAsync(quiz));
        await (await api.Client(activeChild).PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 30,
            ResultAnswers = [new SubmitResultAnswerRequest { QuestionId = question.Id, AnswerId = question.Answers[0].Id }],
        })).ShouldHaveStatus(HttpStatusCode.Created);

        var (weekStart, _) = ParentWeeklyDigest.CompletedWeekBefore(DateTime.UtcNow);
        using (var setup = api.Services.CreateScope())
        {
            var db = setup.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            // The result counts toward last week, the period the job reports on.
            await db.Database.ExecuteSqlInterpolatedAsync(
                $"UPDATE result SET \"AttemptedAt\" = {weekStart.AddDays(1)} WHERE \"UserId\" = {activeChild.Id}");

            // More quiet children than one page of links, so the job must read several pages.
            var children = Enumerable.Range(0, 501)
                .Select(index => AppUser.CreateManagedChild($"bulk{Guid.NewGuid():N}"[..16], $"Quiet {index}"))
                .ToList();
            db.Users.AddRange(children);
            await db.SaveChangesAsync();
            db.Set<ParentStudentLink>().AddRange(children.Select(child =>
                ParentStudentLink.CreateManagedChildLink(parent.Id, child.Id, DateTime.UtcNow)));
            await db.SaveChangesAsync();
        }

        var jobs = new RecordingJobManager();
        await using var host = api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("Database:MigrateOnStartup", "false");
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IBackgroundJobManager>();
                services.AddSingleton<IBackgroundJobManager>(jobs);
            });
        });
        async Task<List<int>> GenerateAsync()
        {
            jobs.ScheduledDigestIds.Clear();
            using var scope = host.Services.CreateScope();
            await scope.ServiceProvider.GetRequiredService<GenerateParentWeeklyDigestsJob>().ExecuteAsync(CancellationToken.None);
            var parentDigestIds = await scope.ServiceProvider.GetRequiredService<ApplicationDbContext>()
                .Set<ParentWeeklyDigest>()
                .Where(digest => digest.ParentId == parent.Id && digest.WeekStartUtc == weekStart)
                .Select(digest => digest.Id)
                .ToListAsync();
            Assert.Equal(502, parentDigestIds.Count);
            return jobs.ScheduledDigestIds.Intersect(parentDigestIds).ToList();
        }

        // Quiet weeks get a digest on the family page but no email.
        var activeDigestId = Assert.Single(await GenerateAsync());
        var digest = (await api.Client(parent).GetAsync<PagingResult<ParentWeeklyDigestResponse>>(
            $"/api/analytics/weekly-digests/mine?studentId={activeChild.Id}")).Items.Single();
        Assert.Equal(activeDigestId, digest.Id);
        Assert.Equal(1, digest.QuizzesCompleted);

        // A retry before any delivery schedules the missing email again; after delivery it schedules none.
        Assert.Equal([activeDigestId], await GenerateAsync());
        using (var delivery = host.Services.CreateScope())
        {
            await delivery.ServiceProvider.GetRequiredService<SendWeeklyDigestJob>().ExecuteAsync(activeDigestId, CancellationToken.None);
        }
        Assert.Empty(await GenerateAsync());
        Assert.Single(api.Emails.Sent, email => email.IdempotencyKey == ParentWeeklyDigest.EmailKey(activeDigestId));
    }

    /// <summary>Records the weekly digest emails the job schedules instead of running them.</summary>
    private sealed class RecordingJobManager : IBackgroundJobManager
    {
        public List<int> ScheduledDigestIds { get; } = [];

        public string Enqueue<T>(Expression<Func<T, Task>> methodCall) => Guid.NewGuid().ToString();

        public string Schedule<T>(Expression<Func<T, Task>> methodCall, TimeSpan delay)
        {
            if (typeof(T) == typeof(SendWeeklyDigestJob) && methodCall.Body is MethodCallExpression call)
            {
                var digestId = Expression.Lambda<Func<int>>(Expression.Convert(call.Arguments[0], typeof(int))).Compile()();
                ScheduledDigestIds.Add(digestId);
            }

            return Guid.NewGuid().ToString();
        }
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task ChildDashboard_UnlinkedParent_ReturnsNotFound()
    {
        var parent = await api.CreateUserAsync("parent", PersonaType.Parent);
        var student = await api.CreateUserAsync("child");

        await api.Client(parent).GetJsonAsync($"/api/analytics/children/{student.Id}/dashboard", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ParentEndpoints_StudentOnly_ReturnForbidden()
    {
        var student = await api.CreateUserAsync("child");
        var client = api.Client(student);

        await client.GetJsonAsync($"/api/analytics/children/{student.Id}/dashboard", HttpStatusCode.Forbidden);
        await client.GetJsonAsync("/api/analytics/weekly-digests/mine", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task DigestDelivery_AfterUnlink_SkipsQueuedEmail()
    {
        var parent = await api.CreateUserAsync("parent", PersonaType.Parent);
        var student = await api.CreateUserAsync("child");
        await LinkParentAsync(parent, student);
        var client = api.Client(parent);
        using (var scope = api.Services.CreateScope())
        {
            await scope.ServiceProvider.GetRequiredService<GenerateParentWeeklyDigestsJob>().ExecuteAsync(CancellationToken.None);
        }

        var digest = Assert.Single((await client.GetAsync<PagingResult<ParentWeeklyDigestResponse>>(
            "/api/analytics/weekly-digests/mine")).Items);
        var link = Assert.Single(await client.GetAsync<List<LinkedChildResponse>>("/api/family/children"));
        await (await client.DeleteAsync($"/api/family/links/{link.LinkId}")).ShouldHaveStatus(HttpStatusCode.NoContent);
        using var delivery = api.Services.CreateScope();
        await delivery.ServiceProvider.GetRequiredService<SendWeeklyDigestJob>().ExecuteAsync(digest.Id, CancellationToken.None);
        Assert.DoesNotContain(api.Emails.Sent, e => e.IdempotencyKey == $"weekly-digest-{digest.Id}");
    }

    [Theory]
    [InlineData("HTTP 422", 1)]
    [InlineData("HTTP 503", 4)]
    public async Task DigestDelivery_FailuresStopAtFinalAttempt(string error, int attemptsUntilFinal)
    {
        var parent = await api.CreateUserAsync("parent", PersonaType.Parent);
        var student = await api.CreateUserAsync("child");
        await LinkParentAsync(parent, student);
        using (var scope = api.Services.CreateScope())
        {
            await scope.ServiceProvider.GetRequiredService<GenerateParentWeeklyDigestsJob>().ExecuteAsync(CancellationToken.None);
        }

        var digest = Assert.Single((await api.Client(parent).GetAsync<PagingResult<ParentWeeklyDigestResponse>>(
            "/api/analytics/weekly-digests/mine")).Items);
        var key = $"weekly-digest-{digest.Id}";
        api.Emails.FailNext(key, 10, error);
        var permanent = attemptsUntilFinal == 1;
        for (var attempt = 1; attempt <= attemptsUntilFinal + 1; attempt++)
        {
            using var scope = api.Services.CreateScope();
            var run = scope.ServiceProvider.GetRequiredService<SendWeeklyDigestJob>().ExecuteAsync(digest.Id, CancellationToken.None);
            if (permanent || attempt > attemptsUntilFinal)
            {
                await run;
            }
            else
            {
                // Temporary failures throw so Hangfire retries, including the final recorded attempt.
                await Assert.ThrowsAsync<InvalidOperationException>(() => run);
            }
        }

        Assert.DoesNotContain(api.Emails.Sent, e => e.IdempotencyKey == key);
        using var verify = api.Services.CreateScope();
        var audit = await verify.ServiceProvider.GetRequiredService<ApplicationDbContext>().Set<OutboundEmail>()
            .Where(e => e.TemplateKey == key)
            .OrderBy(e => e.Id)
            .Select(e => new { e.Status, e.ErrorMessage })
            .ToListAsync();
        Assert.Equal(attemptsUntilFinal, audit.Count);
        Assert.All(audit, row => Assert.Equal(OutboundEmailStatus.Failed, row.Status));
        Assert.Equal("Final delivery failure", audit[^1].ErrorMessage);
    }

    [Fact]
    public async Task MarkDigestAsRead_AnotherParentsDigest_ReturnsNotFound()
    {
        var parent = await api.CreateUserAsync("parent", PersonaType.Parent);
        var other = await api.CreateUserAsync("other", PersonaType.Parent);
        var student = await api.CreateUserAsync("child");
        await LinkParentAsync(parent, student);
        using (var scope = api.Services.CreateScope())
        {
            await scope.ServiceProvider.GetRequiredService<GenerateParentWeeklyDigestsJob>().ExecuteAsync(CancellationToken.None);
        }

        var digest = (await api.Client(parent).GetAsync<PagingResult<ParentWeeklyDigestResponse>>(
            $"/api/analytics/weekly-digests/mine?studentId={student.Id}")).Items.Single();

        await (await api.Client(other).PostAsync($"/api/analytics/weekly-digests/{digest.Id}/read", null))
            .ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Heatmap_AnotherTeacher_ReturnsForbiddenAndStudentRoleIsForbidden()
    {
        var teacher = await api.CreateUserAsync("teacher", PersonaType.Teacher);
        var otherTeacher = await api.CreateUserAsync("teacher", PersonaType.Teacher);
        var student = await api.CreateUserAsync("student");
        var (classroomId, _) = await CreateClassroomAsync(teacher);

        await api.Client(otherTeacher).GetJsonAsync($"/api/classrooms/{classroomId}/heatmap", HttpStatusCode.Forbidden);
        await api.Client(student).GetJsonAsync($"/api/classrooms/{classroomId}/heatmap", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task RemedialAssignment_NoStudentBelowThreshold_ReturnsBadRequest()
    {
        var teacher = await api.CreateUserAsync("teacher", PersonaType.Teacher);
        var (classroomId, _) = await CreateClassroomAsync(teacher);

        var response = await api.Client(teacher).PostAsJsonAsync($"/api/classrooms/{classroomId}/remedial-assignments",
            new CreateRemedialAssignmentRequest { TopicId = TestApi.SeededTopicId });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task SmartPractice_SubjectWithoutQuestions_ReturnsBadRequest()
    {
        var admin = await api.CreateAdminAsync();
        var emptySubjectId = await (await api.Client(admin).PostAsJsonAsync("/api/subjects", new CreateSubjectRequest
        {
            GradeId = TestApi.SeededGradeId,
            Name = $"Empty {Guid.NewGuid():N}"[..16],
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);
        var student = await api.CreateUserAsync("student");

        var response = await api.Client(student).PostAsJsonAsync("/api/analytics/smart-practice",
            new CreateSmartPracticeRequest { SubjectId = emptySubjectId });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task SmartPractice_UnknownSubject_ReturnsNotFound()
    {
        var student = await api.CreateUserAsync("student");

        var response = await api.Client(student).PostAsJsonAsync("/api/analytics/smart-practice",
            new CreateSmartPracticeRequest { SubjectId = int.MaxValue });

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task AnalyticsEndpoints_Anonymous_ReturnUnauthorized()
    {
        var client = api.Client();

        await client.GetJsonAsync("/api/analytics/skill-map/mine", HttpStatusCode.Unauthorized);
        await client.GetJsonAsync("/api/analytics/mistakes/mine", HttpStatusCode.Unauthorized);
        await (await client.PostAsJsonAsync("/api/analytics/smart-practice", new CreateSmartPracticeRequest { SubjectId = 1 }))
            .ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    #endregion

    #region Validation cases

    [Theory]
    [InlineData(0)]
    [InlineData(31)]
    public async Task SmartPractice_QuestionCountOutOfRange_ReturnsBadRequest(int questionCount)
    {
        var student = await api.CreateUserAsync("student");

        var response = await api.Client(student).PostAsJsonAsync("/api/analytics/smart-practice",
            new CreateSmartPracticeRequest { SubjectId = TestApi.SeededSubjectId, QuestionCount = questionCount });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task RemedialAssignment_ThresholdOutOfRange_ReturnsBadRequest()
    {
        var teacher = await api.CreateUserAsync("teacher", PersonaType.Teacher);
        var (classroomId, _) = await CreateClassroomAsync(teacher);

        var response = await api.Client(teacher).PostAsJsonAsync($"/api/classrooms/{classroomId}/remedial-assignments",
            new CreateRemedialAssignmentRequest { TopicId = TestApi.SeededTopicId, MasteryThreshold = 101m });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    #endregion
}
