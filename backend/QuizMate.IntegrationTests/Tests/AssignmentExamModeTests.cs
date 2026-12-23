using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using QuizMate.Application.Leaderboards.Jobs;
using QuizMate.Contracts.Leaderboards.Responses;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Domain.Results.Repositories;
using QuizMate.Contracts.Classrooms.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;
using QuizMate.Domain.Enums;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

/// <summary>
/// An exam assignment hides correctness, points per answer and explanations from the student until its due date passes or
/// the teacher closes it, and refuses new attempts once its answers are out. Practice assignments give feedback at once.
/// Once students have attempted it, a change that would hide released answers again is refused, and while the answers are
/// hidden a targeted student cannot take the same quiz solo.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class AssignmentExamModeTests(QuizMateApiFactory api)
{
    #region Helpers

    private sealed record ExamSetup(TestUser Teacher, TestUser Student, QuizResponse Quiz, int AssignmentId);

    private async Task<ExamSetup> CreateAssignmentAsync(AssignmentMode mode
        , DateTime? dueAt = null
        , bool showCorrectAnswersAfterDue = true
        , bool isPublicQuiz = false
        , bool fillInTheBlank = false)
    {
        var teacher = await api.CreateUserAsync("teacher", PersonaType.Teacher);
        var student = await api.CreateUserAsync("student");
        var teacherClient = api.Client(teacher);

        var request = JsonSerializer.SerializeToNode(TestApi.QuizRequest(isPublic: isPublicQuiz))!.AsObject();
        if (fillInTheBlank)
        {
            request["questions"] = JsonSerializer.SerializeToNode(new[]
            {
                new
                {
                    text = "Capital of Vietnam?",
                    questionType = "FillInTheBlank",
                    points = 1,
                    answers = new[] { new { text = "Hanoi", isCorrect = true }, new { text = "Ha Noi", isCorrect = true } },
                },
            });
        }

        var quizId = await (await teacherClient.PostAsJsonAsync("/api/quizzes", request))
            .ShouldHaveStatus<int>(HttpStatusCode.Created);
        var quiz = await teacherClient.GetAsync<QuizResponse>($"/api/quizzes/{quizId}/draft");

        var classroomId = await (await teacherClient.PostAsJsonAsync("/api/classrooms", new
        {
            name = $"Class {Guid.NewGuid():N}"[..16],
            educationStage = EducationStage.UpperSecondary,
            subjectId = TestApi.SeededSubjectId,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);
        var classroom = await teacherClient.GetAsync<ClassroomResponse>($"/api/classrooms/{classroomId}");
        await (await api.Client(student).PostAsJsonAsync("/api/classrooms/join", new { joinCode = classroom.JoinCode }))
            .ShouldHaveStatus(HttpStatusCode.OK);

        var assignmentId = await (await teacherClient.PostAsJsonAsync($"/api/classrooms/{classroomId}/assignments", new
        {
            quizId,
            title = "Unit test",
            mode,
            dueAt,
            showCorrectAnswersAfterDue,
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        return new ExamSetup(teacher, student, quiz, assignmentId);
    }

    private async Task<HttpResponseMessage> SubmitAsync(ExamSetup setup)
    {
        var questions = await api.GetPublishedQuestionsAsync(setup.Quiz);
        return await api.Client(setup.Student).PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = setup.Quiz.Id,
            AssignmentId = setup.AssignmentId,
            TimeTaken = 30,
            ResultAnswers = questions.Select(question => new SubmitResultAnswerRequest
            {
                QuestionId = question.Id,
                AnswerId = question.Answers.First(answer => answer.IsCorrect).Id,
            }).ToList(),
        });
    }

    private async Task<HttpResponseMessage> SubmitSoloAsync(ExamSetup setup)
    {
        var questions = await api.GetPublishedQuestionsAsync(setup.Quiz);
        return await api.Client(setup.Student).PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = setup.Quiz.Id,
            TimeTaken = 30,
            ResultAnswers = questions.Select(question => new SubmitResultAnswerRequest
            {
                QuestionId = question.Id,
                AnswerId = question.Answers.First(answer => answer.IsCorrect).Id,
            }).ToList(),
        });
    }

    private Task<HttpResponseMessage> UpdateExamAsync(ExamSetup setup, DateTime? dueAt, AssignmentMode mode = AssignmentMode.Exam) =>
        api.Client(setup.Teacher).PutAsJsonAsync($"/api/assignments/{setup.AssignmentId}", new
        {
            title = "Unit test",
            targetType = AssignmentTargetType.WholeClass,
            mode,
            dueAt,
            showCorrectAnswersAfterDue = true,
        });

    private Task<HttpResponseMessage> CloseAsync(ExamSetup setup) =>
        api.Client(setup.Teacher).PostAsync($"/api/assignments/{setup.AssignmentId}/close", null);

    private Task<HttpResponseMessage> ReopenAsync(ExamSetup setup) =>
        api.Client(setup.Teacher).PostAsync($"/api/assignments/{setup.AssignmentId}/reopen", null);

    private async Task<int> SubmitCreatedAsync(ExamSetup setup) =>
        await (await SubmitAsync(setup)).ShouldHaveStatus<int>(HttpStatusCode.Created);

    private static void AssertHidden(ResultResponse result)
    {
        Assert.False(result.AnswersRevealed);
        Assert.Equal(0m, result.Score);
        Assert.Equal(0, result.CorrectAnswersCount);
        Assert.Equal(0, result.IncorrectAnswersCount);
        Assert.False(result.IsPassed);
        Assert.Equal(0d, result.PassRate);
        Assert.All(result.ResultAnswers, answer =>
        {
            Assert.Null(answer.IsCorrect);
            Assert.Null(answer.EarnedPoints);
        });
        Assert.All(result.Quiz.Questions, question =>
        {
            Assert.Null(question.Explanation);
            Assert.Null(question.GradingConfig);
            Assert.All(question.Answers, answer => Assert.False(answer.IsCorrect));
        });
    }

    private static void AssertRevealed(ResultResponse result)
    {
        Assert.True(result.AnswersRevealed);
        Assert.All(result.ResultAnswers, answer =>
        {
            Assert.True(answer.IsCorrect);
            Assert.Equal(1m, answer.EarnedPoints);
        });
        Assert.All(result.Quiz.Questions, question =>
        {
            Assert.StartsWith("Explanation", question.Explanation);
            Assert.Single(question.Answers, answer => answer.IsCorrect);
        });
    }

    #endregion

    #region Happy cases

    [Fact]
    public async Task Exam_HidesAcceptedTextInDetailAndHistoryUntilRelease()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Exam, DateTime.UtcNow.AddDays(1), fillInTheBlank: true);
        var client = api.Client(setup.Student);
        var question = Assert.Single(await api.GetPublishedQuestionsAsync(setup.Quiz));
        var id = await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = setup.Quiz.Id,
            AssignmentId = setup.AssignmentId,
            TimeTaken = 15,
            ResultAnswers = [new SubmitResultAnswerRequest { QuestionId = question.Id, TextAnswer = "Unknown" }],
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        var detail = await client.GetAsync<ResultResponse>($"/api/results/{id}");
        var history = await client.GetJsonAsync("/api/results/mine");
        Assert.Empty(Assert.Single(detail.Quiz.Questions).Answers);
        var row = Assert.Single(history["items"]!.AsArray())!.AsObject();
        // A list row carries totals only, and hides them until the assignment reveals its answers.
        Assert.False(row.ContainsKey("quiz"));
        Assert.False(row.ContainsKey("resultAnswers"));
        Assert.False(row["answersRevealed"]!.GetValue<bool>());
        Assert.Equal(0m, row["score"]!.GetValue<decimal>());

        await (await CloseAsync(setup)).ShouldHaveStatus(HttpStatusCode.OK);
        var released = await client.GetAsync<ResultResponse>($"/api/results/{id}");
        Assert.Contains(Assert.Single(released.Quiz.Questions).Answers, answer => answer.Text == "Hanoi");
    }

    [Fact]
    public async Task Republish_TakeAndSubmitUseTheAssignedCopy()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Practice);
        var quiz = setup.Quiz;
        var teacher = api.Client(setup.Teacher);
        var url = $"/api/quizzes/{quiz.Id}";
        var original = await api.GetPublishedQuestionsAsync(quiz);
        var kept = quiz.Questions[0];
        await (await teacher.PutAsJsonAsync($"{url}/draft", new SaveQuizDraftRequest
        {
            Title = "Replacement quiz",
            SubjectId = quiz.SubjectId,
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
        await (await teacher.PostAsync($"{url}/publish", null)).ShouldHaveStatus(HttpStatusCode.OK);
        Assert.NotEqual(quiz.PublishedId, (await teacher.GetAsync<QuizResponse>($"{url}/draft")).PublishedId);

        var take = await api.Client(setup.Student).GetAsync<TakeQuizResponse>($"/api/assignments/{setup.AssignmentId}/take");
        Assert.Equal(quiz.PublishedId, take.PublishedId);
        Assert.Equal(quiz.Title, take.Title);
        Assert.Equal(original.Select(question => question.Id), take.Questions.Select(question => question.Id));
        await SubmitCreatedAsync(setup);
    }

    [Fact]
    public async Task Exam_LeaderboardExcludesHiddenScoresUntilClose()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Exam, DateTime.UtcNow.AddDays(1), isPublicQuiz: true);
        await SubmitCreatedAsync(setup);
        var client = api.Client(setup.Student);
        var quizId = setup.Quiz.Id;
        var url = $"/api/quizzes/{quizId}/leaderboard";
        using var scope = api.Services.CreateScope();
        var repo = scope.ServiceProvider.GetRequiredService<IResultRepository>();
        Assert.Null(await repo.GetBestAsync(quizId, setup.Student.Id, CancellationToken.None));
        Assert.Empty(await repo.ListBestByQuizAsync(quizId, CancellationToken.None));
        Assert.Empty(await repo.GetBestQueryByQuiz(quizId, [setup.Student.Id]).ToListAsync());
        Assert.Empty((await client.GetAsync<QuizLeaderboardResponse>(url)).Entries);

        await (await CloseAsync(setup)).ShouldHaveStatus(HttpStatusCode.OK);
        await scope.ServiceProvider.GetRequiredService<UpdateQuizLeaderboardJob>()
            .RefreshReleasedAsync(quizId, CancellationToken.None);
        Assert.Equal(setup.Student.Id, Assert.Single((await client.GetAsync<QuizLeaderboardResponse>(url)).Entries).UserId);
    }

    [Fact]
    public async Task Exam_HiddenScoreCannotReplaceAnEarlierVisibleScore()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Exam, DateTime.UtcNow.AddDays(1), isPublicQuiz: true);
        var client = api.Client(setup.Student);
        await (await CloseAsync(setup)).ShouldHaveStatus(HttpStatusCode.OK);
        var question = (await api.GetPublishedQuestionsAsync(setup.Quiz))[0];
        await (await client.PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = setup.Quiz.Id,
            TimeTaken = 10,
            ResultAnswers = [new SubmitResultAnswerRequest
            {
                QuestionId = question.Id,
                AnswerId = question.Answers.First(answer => !answer.IsCorrect).Id,
            }],
        })).ShouldHaveStatus(HttpStatusCode.Created);
        await (await ReopenAsync(setup)).ShouldHaveStatus(HttpStatusCode.OK);
        await SubmitCreatedAsync(setup);

        var url = $"/api/quizzes/{setup.Quiz.Id}/leaderboard";
        var visible = Assert.Single((await client.GetAsync<QuizLeaderboardResponse>(url)).Entries);
        Assert.Equal(0m, visible.Score);
        Assert.Equal(10, visible.TimeTaken);
    }

    [Fact]
    public async Task ExamBeforeDue_HidesAnswersFromStudent()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Exam, dueAt: DateTime.UtcNow.AddDays(1));
        var resultId = await SubmitCreatedAsync(setup);
        var client = api.Client(setup.Student);

        AssertHidden(await client.GetAsync<ResultResponse>($"/api/results/{resultId}"));
        var mine = await client.GetAsync<PagingResult<ResultSummaryResponse>>("/api/results/mine");
        var row = Assert.Single(mine.Items, result => result.Id == resultId);
        Assert.False(row.AnswersRevealed);
        Assert.Equal(0m, row.Score);
        Assert.Equal(0, row.CorrectAnswersCount);
        Assert.Equal(0, row.IncorrectAnswersCount);
        Assert.False(row.IsPassed);
        Assert.Equal(0d, row.PassRate);
        Assert.False(row.CanRetryMissed);
    }

    [Fact]
    public async Task ExamClosedByTeacher_RevealsAnswers()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Exam, dueAt: DateTime.UtcNow.AddDays(1));
        var resultId = await SubmitCreatedAsync(setup);

        await (await api.Client(setup.Teacher).PostAsync($"/api/assignments/{setup.AssignmentId}/close", null))
            .ShouldHaveStatus(HttpStatusCode.OK);

        AssertRevealed(await api.Client(setup.Student).GetAsync<ResultResponse>($"/api/results/{resultId}"));
    }

    [Fact]
    public async Task ExamWithoutAnswerRelease_StaysHiddenAfterClose()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Exam, showCorrectAnswersAfterDue: false);
        var resultId = await SubmitCreatedAsync(setup);

        await (await api.Client(setup.Teacher).PostAsync($"/api/assignments/{setup.AssignmentId}/close", null))
            .ShouldHaveStatus(HttpStatusCode.OK);

        AssertHidden(await api.Client(setup.Student).GetAsync<ResultResponse>($"/api/results/{resultId}"));
    }

    [Fact]
    public async Task ExamPastDueWithoutAnswerRelease_AcceptsLateSubmission()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Exam
            , dueAt: DateTime.UtcNow.AddMinutes(-5)
            , showCorrectAnswersAfterDue: false);

        var resultId = await SubmitCreatedAsync(setup);

        AssertHidden(await api.Client(setup.Student).GetAsync<ResultResponse>($"/api/results/{resultId}"));
    }

    [Fact]
    public async Task Practice_RevealsAnswersImmediately()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Practice, dueAt: DateTime.UtcNow.AddDays(1));
        var resultId = await SubmitCreatedAsync(setup);

        AssertRevealed(await api.Client(setup.Student).GetAsync<ResultResponse>($"/api/results/{resultId}"));
    }

    [Fact]
    public async Task AdminReadingStudentExam_SeesFullReview()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Exam, dueAt: DateTime.UtcNow.AddDays(1));
        var resultId = await SubmitCreatedAsync(setup);
        var admin = await api.CreateAdminAsync();

        AssertRevealed(await api.Client(admin).GetAsync<ResultResponse>($"/api/results/{resultId}"));
    }

    [Fact]
    public async Task ReopenExamWithoutAnswerRelease_AcceptsAttemptsAgain()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Exam, showCorrectAnswersAfterDue: false);
        await SubmitCreatedAsync(setup);
        await (await CloseAsync(setup)).ShouldHaveStatus(HttpStatusCode.OK);

        await (await ReopenAsync(setup)).ShouldHaveStatus(HttpStatusCode.OK);

        await SubmitCreatedAsync(setup);
    }

    [Fact]
    public async Task PracticeWithoutAttempts_CanBecomeAnExam()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Practice);

        await (await UpdateExamAsync(setup, DateTime.UtcNow.AddDays(1))).ShouldHaveStatus(HttpStatusCode.OK);
    }

    [Fact]
    public async Task SoloAttempt_AfterExamAnswersReleased_IsAccepted()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Exam, dueAt: DateTime.UtcNow.AddDays(1), isPublicQuiz: true);
        await (await CloseAsync(setup)).ShouldHaveStatus(HttpStatusCode.OK);

        await (await SubmitSoloAsync(setup)).ShouldHaveStatus(HttpStatusCode.Created);
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task ReopenExamAfterAnswersReleased_ReturnsConflict()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Exam, dueAt: DateTime.UtcNow.AddDays(1));
        await SubmitCreatedAsync(setup);
        await (await CloseAsync(setup)).ShouldHaveStatus(HttpStatusCode.OK);

        await (await ReopenAsync(setup)).ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task MovingDueLaterAfterAnswersReleased_ReturnsConflict()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Exam, dueAt: DateTime.UtcNow.AddDays(1));
        await SubmitCreatedAsync(setup);
        await (await UpdateExamAsync(setup, DateTime.UtcNow.AddMinutes(-5))).ShouldHaveStatus(HttpStatusCode.OK);

        await (await UpdateExamAsync(setup, DateTime.UtcNow.AddDays(1))).ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task PracticeWithAttempts_CannotBecomeAnExam()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Practice);
        await SubmitCreatedAsync(setup);

        await (await UpdateExamAsync(setup, DateTime.UtcNow.AddDays(1))).ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task SoloAttempt_WhileExamHidesAnswers_ReturnsConflict()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Exam, dueAt: DateTime.UtcNow.AddDays(1), isPublicQuiz: true);

        var solo = await api.Client(setup.Student).GetAsync<TakeQuizResponse>($"/api/quizzes/{setup.Quiz.Id}");
        Assert.Equal("assignment", solo.AccessBlock);
        Assert.Empty(solo.Questions);
        var assigned = await api.Client(setup.Student).GetAsync<TakeQuizResponse>($"/api/assignments/{setup.AssignmentId}/take");
        Assert.NotEmpty(assigned.Questions);
        await (await SubmitSoloAsync(setup)).ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task ExamPastDueWithAnswersReleased_RejectsSubmission()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Exam, dueAt: DateTime.UtcNow.AddMinutes(-5));

        await (await SubmitAsync(setup)).ShouldHaveStatus(HttpStatusCode.Conflict);
    }

    #endregion
}
