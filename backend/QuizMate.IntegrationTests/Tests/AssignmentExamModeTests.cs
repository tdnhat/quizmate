using System.Net;
using System.Net.Http.Json;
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
        , bool isPublicQuiz = false)
    {
        var teacher = await api.CreateUserAsync("teacher", PersonaType.Teacher);
        var student = await api.CreateUserAsync("student");
        var teacherClient = api.Client(teacher);

        var quizId = await (await teacherClient.PostAsJsonAsync("/api/quizzes", TestApi.QuizRequest(isPublic: isPublicQuiz)))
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
    public async Task ExamBeforeDue_HidesAnswersFromStudent()
    {
        var setup = await CreateAssignmentAsync(AssignmentMode.Exam, dueAt: DateTime.UtcNow.AddDays(1));
        var resultId = await SubmitCreatedAsync(setup);
        var client = api.Client(setup.Student);

        AssertHidden(await client.GetAsync<ResultResponse>($"/api/results/{resultId}"));
        var mine = await client.GetAsync<PagingResult<ResultResponse>>("/api/results/mine");
        AssertHidden(Assert.Single(mine.Items, result => result.Id == resultId));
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
