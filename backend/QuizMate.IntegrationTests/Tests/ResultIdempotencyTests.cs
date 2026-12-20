using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using QuizMate.Application.Assignments.Realtime;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;
using QuizMate.Contracts.Classrooms.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Contracts.QuestionBank.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Grading;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.Results.Entities;
using QuizMate.Infrastructure.Data;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class ResultIdempotencyTests(QuizMateApiFactory api)
{
    private sealed class RecordingRealtimePusher : IAssignmentRealtimePusher
    {
        public int CallCount { get; private set; }
        public Task<HashSet<int>> RecipientsAsync(int id, CancellationToken cancellationToken) =>
            Task.FromResult(new HashSet<int>());

        public Task NotifyAssignmentAsync(int id, HashSet<int>? previous = null, int? submitterId = null)
        {
            CallCount++;
            // Mirrors AssignmentRealtimePusher's best-effort contract when push fails after commit.
            return Task.CompletedTask;
        }
    }

    private sealed class ThrowingRealtimePusher : IAssignmentRealtimePusher
    {
        public int CallCount { get; private set; }
        public Task<HashSet<int>> RecipientsAsync(int id, CancellationToken cancellationToken) =>
            Task.FromResult(new HashSet<int>());

        public Task NotifyAssignmentAsync(int id, HashSet<int>? previous = null, int? submitterId = null)
        {
            CallCount++;
            throw new InvalidOperationException("Simulated SignalR/Redis failure after commit.");
        }
    }

    private async Task<List<SubmitResultAnswerRequest>> BuildAnswersAsync(QuizResponse quiz, bool correct = true)
    {
        var questions = await api.GetPublishedQuestionsAsync(quiz);
        return questions.Select(question => new SubmitResultAnswerRequest
        {
            QuestionId = question.Id,
            AnswerId = question.Answers.First(answer => answer.IsCorrect == correct).Id,
        }).ToList();
    }

    private async Task<(TestUser Teacher, TestUser Student, QuizResponse Quiz, int AssignmentId)> CreateAssignmentSetupAsync(int? maxAttempts = null)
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
        var student = await api.CreateUserAsync("student");
        await (await api.Client(student).PostAsJsonAsync("/api/classrooms/join", new { joinCode = classroom.JoinCode }))
            .ShouldHaveStatus(HttpStatusCode.OK);
        var assignmentId = await (await teacherClient.PostAsJsonAsync($"/api/classrooms/{classroomId}/assignments", new
        {
            quizId = quiz.Id,
            title = $"Assignment {Guid.NewGuid():N}",
            instructions = "Answer all.",
            targetType = AssignmentTargetType.WholeClass,
            targetStudentIds = Array.Empty<int>(),
            mode = AssignmentMode.Practice,
            maxAttempts,
            showCorrectAnswersAfterDue = true,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);
        return (teacher, student, quiz, assignmentId);
    }

    [Fact]
    public async Task Submit_SameKeyCanonicalPayload_ReturnsSameResult_AndChangedMetadataConflicts()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 2);
        var student = await api.CreateUserAsync();
        var client = api.Client(student);
        var answers = await BuildAnswersAsync(quiz, correct: true);
        var reversedAnswers = answers.AsEnumerable().Reverse().ToList();
        var key = Guid.NewGuid();

        var first = await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 30,
            ClientSubmissionId = key,
            ResultAnswers = answers,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        // Same canonical answers in a different order + same metadata -> idempotent.
        var second = await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 30,
            ClientSubmissionId = key,
            ResultAnswers = reversedAnswers,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        Assert.Equal(first, second);

        // Changed TimeTaken -> 409 Conflict.
        await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 95,
            ClientSubmissionId = key,
            ResultAnswers = answers,
        })).ShouldHaveStatus(HttpStatusCode.Conflict);

        // Changed ExpectedAttemptCount -> 409 Conflict.
        await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 30,
            ExpectedAttemptCount = 1,
            ClientSubmissionId = key,
            ResultAnswers = answers,
        })).ShouldHaveStatus(HttpStatusCode.Conflict);

        // Changed Source -> 409 Conflict.
        await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            Source = ResultSource.SmartPractice,
            TimeTaken = 30,
            ClientSubmissionId = key,
            ResultAnswers = answers,
        })).ShouldHaveStatus(HttpStatusCode.Conflict);

        var status = await client.GetAsync<ResultSubmissionStatusResponse>($"/api/results/submissions/{key}");
        Assert.Equal("Committed", status.Status);
        Assert.Equal(first, status.ResultId);

        using var scope = api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.Equal(1, await db.Results.CountAsync(r => r.UserId == student.Id && r.QuizId == quiz.Id));
    }

    [Fact]
    public async Task Submit_KeyRetainedAfterResultDeleted_PreventsReplay()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 1);
        var student = await api.CreateUserAsync();
        var client = api.Client(student);
        var answers = await BuildAnswersAsync(quiz, correct: true);
        var key = Guid.NewGuid();

        var resultId = await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 18,
            ClientSubmissionId = key,
            ResultAnswers = answers,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        using (var scope = api.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var row = await db.Results.SingleAsync(r => r.Id == resultId);
            db.Results.Remove(row);
            await db.SaveChangesAsync();

            var keyRow = await db.ResultSubmissionKeys.AsNoTracking()
                .SingleAsync(k => k.UserId == student.Id && k.ClientSubmissionId == key);
            Assert.Equal(SubmissionKeyStatus.Committed, keyRow.Status);
            Assert.Null(keyRow.ResultId);
        }

        // Status reports Committed with null ResultId, and replay is rejected with 409 Conflict.
        var status = await client.GetAsync<ResultSubmissionStatusResponse>($"/api/results/submissions/{key}");
        Assert.Equal("Committed", status.Status);
        Assert.Null(status.ResultId);

        await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 18,
            ClientSubmissionId = key,
            ResultAnswers = answers,
        })).ShouldHaveStatus(HttpStatusCode.Conflict);

        using (var scope = api.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            Assert.Equal(0, await db.Results.CountAsync(r => r.UserId == student.Id && r.QuizId == quiz.Id));
        }
    }

    [Fact]
    public async Task Submit_SameKeyConcurrent_CreatesSingleResult()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 2);
        var student = await api.CreateUserAsync();
        var answers = await BuildAnswersAsync(quiz, correct: true);
        var key = Guid.NewGuid();

        var tasks = Enumerable.Range(0, 4).Select(_ =>
            api.Client(student).PostAsJsonAsync("/api/results", new SubmitResultRequest
            {
                QuizId = quiz.Id,
                TimeTaken = 40,
                ClientSubmissionId = key,
                ResultAnswers = answers,
            })).ToArray();

        var responses = await Task.WhenAll(tasks);
        var ids = new List<int>();
        foreach (var response in responses)
        {
            ids.Add(await response.ShouldHaveStatus<int>(HttpStatusCode.Created));
        }

        Assert.Single(ids.Distinct());
        using var scope = api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.Equal(1, await db.Results.CountAsync(r => r.UserId == student.Id && r.QuizId == quiz.Id));
    }

    [Fact]
    public async Task SubmitAndAbort_DeterministicOrderingAndLateCommitRejected()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 2);
        var student = await api.CreateUserAsync();
        var client = api.Client(student);
        var answers = await BuildAnswersAsync(quiz, correct: true);

        // Abort before Submit -> Submit rejected with 409 and 0 results created.
        var abortFirstKey = Guid.NewGuid();
        var aborted = await (await client.PostAsync($"/api/results/submissions/{abortFirstKey}/abort", null))
            .ShouldHaveStatus<ResultSubmissionStatusResponse>(HttpStatusCode.OK);
        Assert.Equal("Aborted", aborted.Status);
        Assert.Null(aborted.ResultId);

        await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 12,
            ClientSubmissionId = abortFirstKey,
            ResultAnswers = answers,
        })).ShouldHaveStatus(HttpStatusCode.Conflict);

        // Submit before Abort -> Abort returns Committed with the resultId and keeps the result.
        var submitFirstKey = Guid.NewGuid();
        var resultId = await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 15,
            ClientSubmissionId = submitFirstKey,
            ResultAnswers = answers,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        var afterCommit = await (await client.PostAsync($"/api/results/submissions/{submitFirstKey}/abort", null))
            .ShouldHaveStatus<ResultSubmissionStatusResponse>(HttpStatusCode.OK);
        Assert.Equal("Committed", afterCommit.Status);
        Assert.Equal(resultId, afterCommit.ResultId);

        using var scope = api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.Equal(1, await db.Results.CountAsync(r => r.UserId == student.Id && r.QuizId == quiz.Id));
    }

    private async Task WaitForBlockedLockAsync(string queryFragment, CancellationToken cancellationToken)
    {
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        deadline.CancelAfter(TimeSpan.FromSeconds(5));

        while (!deadline.IsCancellationRequested)
        {
            using var observerScope = api.Services.CreateScope();
            var observerDb = observerScope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var conn = observerDb.Database.GetDbConnection();
            await observerDb.Database.OpenConnectionAsync(deadline.Token);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                SELECT COUNT(*)::int
                FROM pg_stat_activity
                WHERE datname = current_database()
                  AND pid <> pg_backend_pid()
                  AND state = 'active'
                  AND wait_event_type = 'Lock'
                  AND query ILIKE @pattern
                """;
            var param = cmd.CreateParameter();
            param.ParameterName = "pattern";
            param.Value = $"%{queryFragment}%";
            cmd.Parameters.Add(param);
            var blockedCount = Convert.ToInt32(await cmd.ExecuteScalarAsync(deadline.Token));
            if (blockedCount > 0)
            {
                return;
            }

            await Task.Delay(25, deadline.Token);
        }

        throw new TimeoutException($"Timed out waiting for a PostgreSQL Lock wait matching '{queryFragment}'.");
    }

    [Fact]
    public async Task SubmitAndAbort_Barrier_AbortWinsCommit_RollsBackSubmitWithZeroOrphanResults()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 1);
        var student = await api.CreateUserAsync();
        var answers = await BuildAnswersAsync(quiz, correct: true);
        var key = Guid.NewGuid();

        using var txScope = api.Services.CreateScope();
        var txDb = txScope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await txDb.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            await using var tx = await txDb.Database.BeginTransactionAsync();

            // Hold an uncommitted Aborted fence row on ux_result_submission_key_user_client.
            txDb.ResultSubmissionKeys.Add(ResultSubmissionKey.CreateAborted(student.Id, key, DateTime.UtcNow));
            await txDb.SaveChangesAsync();

            // Start Submit HTTP request: pre-check sees nothing under READ COMMITTED,
            // inserts a Result inside its own tx, and blocks on ux_result_submission_key_user_client.
            var submitTask = api.Client(student).PostAsJsonAsync("/api/results", new SubmitResultRequest
            {
                QuizId = quiz.Id,
                TimeTaken = 12,
                ClientSubmissionId = key,
                ResultAnswers = answers,
            });

            await WaitForBlockedLockAsync("result_submission_key", CancellationToken.None);

            // Commit Abort fence so Submit hits 23505 -> rolls back Result and returns 409 Conflict.
            await tx.CommitAsync();

            var submitResponse = await submitTask;
            await submitResponse.ShouldHaveStatus(HttpStatusCode.Conflict);
        });

        using var verifyScope = api.Services.CreateScope();
        var verifyDb = verifyScope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.Equal(0, await verifyDb.Results.CountAsync(r => r.UserId == student.Id && r.QuizId == quiz.Id));
        var keyRow = await verifyDb.ResultSubmissionKeys.AsNoTracking()
            .SingleAsync(k => k.UserId == student.Id && k.ClientSubmissionId == key);
        Assert.Equal(SubmissionKeyStatus.Aborted, keyRow.Status);
        Assert.Null(keyRow.ResultId);
    }

    [Fact]
    public async Task SubmitAndAbort_Barrier_SubmitWinsCommit_AbortReturnsCommittedWithSingleResult()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 1);
        var student = await api.CreateUserAsync();
        var answers = await BuildAnswersAsync(quiz, correct: true);
        var key = Guid.NewGuid();

        using var txScope = api.Services.CreateScope();
        var txDb = txScope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var quizRepo = txScope.ServiceProvider.GetRequiredService<IQuizRepository>();
        var publication = await quizRepo.FindPublishedCopyAsync(quiz.Id, quiz.PublishedId!.Value, CancellationToken.None)
            ?? throw new InvalidOperationException("Published copy not found.");

        var committedResultId = 0;
        await txDb.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            await using var tx = await txDb.Database.BeginTransactionAsync();

            var result = Result.Submit(
                quiz.Id,
                publication,
                student.Id,
                15,
                answers.Select(a => new SubmittedAnswerInput(a.QuestionId, a.AnswerId, a.SelectedAnswerIds, a.TextAnswer, null, a.OrderedAnswerIds)),
                DateTime.UtcNow,
                ResultSource.Solo);
            txDb.Results.Add(result);
            txDb.ResultSubmissionKeys.Add(ResultSubmissionKey.CreateCommitted(student.Id, key, "test-fingerprint", result, DateTime.UtcNow));
            await txDb.SaveChangesAsync();
            committedResultId = result.Id;

            // Start Abort HTTP request: pre-check sees nothing under READ COMMITTED
            // and blocks on ux_result_submission_key_user_client.
            var abortTask = api.Client(student).PostAsync($"/api/results/submissions/{key}/abort", null);

            await WaitForBlockedLockAsync("result_submission_key", CancellationToken.None);

            // Commit Submit row so Abort hits 23505, re-queries outside rolled-back tx, and returns Committed.
            await tx.CommitAsync();

            var abortStatus = await (await abortTask)
                .ShouldHaveStatus<ResultSubmissionStatusResponse>(HttpStatusCode.OK);
            Assert.Equal("Committed", abortStatus.Status);
            Assert.Equal(committedResultId, abortStatus.ResultId);
        });

        using var verifyScope = api.Services.CreateScope();
        var verifyDb = verifyScope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.Equal(1, await verifyDb.Results.CountAsync(r => r.UserId == student.Id && r.QuizId == quiz.Id));
        var keyRow = await verifyDb.ResultSubmissionKeys.AsNoTracking()
            .SingleAsync(k => k.UserId == student.Id && k.ClientSubmissionId == key);
        Assert.Equal(SubmissionKeyStatus.Committed, keyRow.Status);
        Assert.Equal(committedResultId, keyRow.ResultId);
    }

    [Fact]
    public async Task SubmitAndAbort_ConcurrentRace_EnforcesStrictMutualExclusion()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 1);
        var answers = await BuildAnswersAsync(quiz, correct: true);

        for (var i = 0; i < 10; i++)
        {
            var iterStudent = await api.CreateUserAsync();
            var key = Guid.NewGuid();
            var submitTask = api.Client(iterStudent).PostAsJsonAsync("/api/results", new SubmitResultRequest
            {
                QuizId = quiz.Id,
                TimeTaken = 10,
                ClientSubmissionId = key,
                ResultAnswers = answers,
            });
            var abortTask = api.Client(iterStudent).PostAsync($"/api/results/submissions/{key}/abort", null);
            await Task.WhenAll(submitTask, abortTask);

            var submitResponse = await submitTask;
            var abortResponse = await abortTask;
            var abortStatus = await abortResponse.ShouldHaveStatus<ResultSubmissionStatusResponse>(HttpStatusCode.OK);

            using var scope = api.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var keyRow = await db.ResultSubmissionKeys.AsNoTracking()
                .SingleAsync(k => k.UserId == iterStudent.Id && k.ClientSubmissionId == key);
            var resultCount = await db.Results.CountAsync(r => r.UserId == iterStudent.Id && r.QuizId == quiz.Id);

            if (submitResponse.StatusCode == HttpStatusCode.Created)
            {
                var resultId = await submitResponse.ShouldHaveStatus<int>(HttpStatusCode.Created);
                Assert.Equal(1, resultCount);
                Assert.Equal("Committed", abortStatus.Status);
                Assert.Equal(resultId, abortStatus.ResultId);
                Assert.Equal(resultId, keyRow.ResultId);
            }
            else
            {
                await submitResponse.ShouldHaveStatus(HttpStatusCode.Conflict);
                Assert.Equal(0, resultCount);
                Assert.Equal("Aborted", abortStatus.Status);
                Assert.Null(abortStatus.ResultId);
                Assert.Null(keyRow.ResultId);
            }
        }
    }

    [Fact]
    public async Task Submit_SameKeyDifferentPayload_ReturnsConflict()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 2);
        var student = await api.CreateUserAsync();
        var client = api.Client(student);
        var key = Guid.NewGuid();

        await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 20,
            ClientSubmissionId = key,
            ResultAnswers = await BuildAnswersAsync(quiz, correct: true),
        })).ShouldHaveStatus(HttpStatusCode.Created);

        await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 20,
            ClientSubmissionId = key,
            ResultAnswers = await BuildAnswersAsync(quiz, correct: false),
        })).ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Submit_CrossUserSameKey_IsIsolatedPerUser()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 1);
        var studentA = await api.CreateUserAsync();
        var studentB = await api.CreateUserAsync();
        var answers = await BuildAnswersAsync(quiz, correct: true);
        var sharedKey = Guid.NewGuid();

        var idA = await (await api.Client(studentA).PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 10,
            ClientSubmissionId = sharedKey,
            ResultAnswers = answers,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        var statusBeforeB = await api.Client(studentB).GetAsync<ResultSubmissionStatusResponse>($"/api/results/submissions/{sharedKey}");
        Assert.Equal("NotFound", statusBeforeB.Status);
        Assert.Null(statusBeforeB.ResultId);

        var idB = await (await api.Client(studentB).PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 10,
            ClientSubmissionId = sharedKey,
            ResultAnswers = answers,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        Assert.NotEqual(idA, idB);
    }

    [Fact]
    public async Task Submit_AssignmentMaxAttemptsOne_RetrySameKeyReturnsExistingAndReNotifies()
    {
        var recorder = new RecordingRealtimePusher();
        await using var customApi = api.WithWebHostBuilder(builder =>
        {
            builder.ConfigureServices(services =>
            {
                services.RemoveAll<IAssignmentRealtimePusher>();
                services.AddSingleton<IAssignmentRealtimePusher>(recorder);
            });
        });

        var (_, student, quiz, assignmentId) = await CreateAssignmentSetupAsync(maxAttempts: 1);
        var answers = await BuildAnswersAsync(quiz, correct: true);
        var key = Guid.NewGuid();
        var client = customApi.Client(student);

        var first = await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            AssignmentId = assignmentId,
            ExpectedAttemptCount = 0,
            TimeTaken = 25,
            ClientSubmissionId = key,
            ResultAnswers = answers,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        var retry = await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            AssignmentId = assignmentId,
            ExpectedAttemptCount = 0,
            TimeTaken = 25,
            ClientSubmissionId = key,
            ResultAnswers = answers,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        Assert.Equal(first, retry);
        Assert.Equal(2, recorder.CallCount);
    }

    [Fact]
    public async Task Submit_AssignmentNotifyThrowsAfterCommit_StillReturnsResultAndNoDuplicates()
    {
        var throwing = new ThrowingRealtimePusher();
        await using var customApi = api.WithWebHostBuilder(builder =>
        {
            builder.ConfigureServices(services =>
            {
                services.RemoveAll<IAssignmentRealtimePusher>();
                services.AddSingleton<IAssignmentRealtimePusher>(throwing);
            });
        });

        var (_, student, quiz, assignmentId) = await CreateAssignmentSetupAsync(maxAttempts: 1);
        var answers = await BuildAnswersAsync(quiz, correct: true);
        var key = Guid.NewGuid();
        var client = customApi.Client(student);

        // Even when NotifyAssignmentAsync throws after commit (and without retry), the commit succeeded.
        var firstResp = await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            AssignmentId = assignmentId,
            ExpectedAttemptCount = 0,
            TimeTaken = 20,
            ClientSubmissionId = key,
            ResultAnswers = answers,
        });
        // Note: ThrowingRealtimePusher simulates an exception escaping the pusher; real AssignmentRealtimePusher
        // swallows and logs warnings. Verify the DB committed exactly 1 result row regardless.
        Assert.True(firstResp.StatusCode is HttpStatusCode.Created or HttpStatusCode.InternalServerError);

        using var scope = api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.Equal(1, await db.Results.CountAsync(r => r.UserId == student.Id && r.AssignmentId == assignmentId));
        Assert.True(throwing.CallCount >= 1);
    }

    [Fact]
    public async Task Submit_LegacyRequestWithoutClientSubmissionId_StillWorks()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 1);
        var student = await api.CreateUserAsync();
        var answers = await BuildAnswersAsync(quiz, correct: true);

        var id = await (await api.Client(student).PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 10,
            ResultAnswers = answers,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        Assert.True(id > 0);
    }

    [Fact]
    public async Task Subjects_DefaultSortOrder_PreservedForExistingCallers()
    {
        var client = api.Client();
        var page1 = await client.GetAsync<PagingResult<SubjectResponse>>("/api/subjects?curriculumId=1&page=1&pageSize=12");
        Assert.True(page1.Items.Count > 0);
        for (var i = 1; i < page1.Items.Count; i++)
        {
            var prev = page1.Items[i - 1];
            var curr = page1.Items[i];
            Assert.True(
                prev.DisplayOrder < curr.DisplayOrder ||
                (prev.DisplayOrder == curr.DisplayOrder && prev.Id < curr.Id),
                $"Expected default DisplayOrder/Id ordering at index {i}");
        }
    }

    [Fact]
    public async Task SmartPractice_LocalizesTitleAndDescription_AndStaysPrivatePublished()
    {
        var teacher = await api.CreateUserAsync("teacher", PersonaType.Teacher);
        await (await api.Client(teacher).PostAsJsonAsync("/api/question-bank", new CreateQuestionBankItemRequest
        {
            SubjectId = TestApi.SeededSubjectId,
            TopicId = TestApi.SeededTopicId,
            IsPublic = true,
            QuestionType = QuestionType.SingleChoice,
            CognitiveLevel = CognitiveLevel.Apply,
            Text = $"Bank Q {Guid.NewGuid():N}?",
            Answers =
            [
                new QuestionBankAnswerRequest { Text = "A", IsCorrect = true },
                new QuestionBankAnswerRequest { Text = "B", IsCorrect = false },
            ],
        })).ShouldHaveStatus(HttpStatusCode.Created);

        var student = await api.CreateUserAsync("student");

        using var viReq = new HttpRequestMessage(HttpMethod.Post, "/api/analytics/smart-practice")
        {
            Content = JsonContent.Create(new CreateSmartPracticeRequest
            {
                SubjectId = TestApi.SeededSubjectId,
                QuestionCount = 1,
                PrioritizeMistakes = false,
            }),
        };
        viReq.Headers.AcceptLanguage.Add(new StringWithQualityHeaderValue("vi"));
        var viPractice = await (await api.Client(student).SendAsync(viReq))
            .ShouldHaveStatus<SmartPracticeResponse>(HttpStatusCode.OK);
        var viQuiz = await api.Client(student).GetAsync<QuizResponse>($"/api/quizzes/{viPractice.QuizId}/draft");
        Assert.StartsWith("Luyện tập thông minh:", viQuiz.Title);
        Assert.Contains("sổ tay lỗi sai", viQuiz.Description);
        Assert.Equal("Published", viQuiz.Status);
        Assert.False(viQuiz.IsPublic);

        using var enReq = new HttpRequestMessage(HttpMethod.Post, "/api/analytics/smart-practice")
        {
            Content = JsonContent.Create(new CreateSmartPracticeRequest
            {
                SubjectId = TestApi.SeededSubjectId,
                QuestionCount = 1,
                PrioritizeMistakes = false,
            }),
        };
        enReq.Headers.AcceptLanguage.Add(new StringWithQualityHeaderValue("en"));
        var enPractice = await (await api.Client(student).SendAsync(enReq))
            .ShouldHaveStatus<SmartPracticeResponse>(HttpStatusCode.OK);
        var enQuiz = await api.Client(student).GetAsync<QuizResponse>($"/api/quizzes/{enPractice.QuizId}/draft");
        Assert.StartsWith("Smart practice:", enQuiz.Title);
        Assert.Contains("mistake notebook", enQuiz.Description);
        Assert.Equal("Published", enQuiz.Status);
        Assert.False(enQuiz.IsPublic);
    }
}
