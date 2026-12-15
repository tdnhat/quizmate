using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using QuizMate.Application.Analytics.Jobs;
using QuizMate.Domain.Results.Repositories;
using QuizMate.Infrastructure.Data;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class ResultTests(QuizMateApiFactory api)
{
    /// <summary>Answers the first <paramref name="correct"/> questions right and the rest wrong.</summary>
    private async Task<int> SubmitAsync(TestUser taker, QuizResponse quiz, int correct)
    {
        var answers = (await api.GetPublishedQuestionsAsync(quiz)).Select((question, i) => new SubmitResultAnswerRequest
        {
            QuestionId = question.Id,
            AnswerId = question.Answers.First(answer => answer.IsCorrect == i < correct).Id,
        }).ToList();

        var response = await api.Client(taker).PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Id,
            TimeTaken = 42,
            ResultAnswers = answers,
        });
        var resultId = (await response.ShouldHaveStatus(HttpStatusCode.Created)).GetValue<int>();
        Assert.True(resultId > 0);
        Assert.Equal($"/api/results/{resultId}", response.Headers.Location?.AbsolutePath);
        return resultId;
    }

    private Task<TakeQuizResponse> GetQuizAsync(int quizId) =>
        api.Client().GetAsync<TakeQuizResponse>($"/api/quizzes/{quizId}");

    [Fact]
    public async Task Retry_GradesOnlyMissesAndPreservesOriginalRankingAndCompletion()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 3);
        var student = await api.CreateUserAsync();
        var client = api.Client(student);
        var originalId = await SubmitAsync(student, quiz, correct: 1);
        var original = await client.GetAsync<ResultResponse>($"/api/results/{originalId}");
        Assert.True(original.CanRetryMissed);
        var missed = original.ResultAnswers.Where(answer => answer.IsCorrect == false)
            .Select(answer => answer.QuestionId).ToHashSet();
        var question = original.Quiz.Questions.First(item => missed.Contains(item.Id));
        var request = new SubmitResultRequest
        {
            QuizId = quiz.Id,
            RetryOfResultId = originalId,
            TimeTaken = 14,
            ResultAnswers = [new SubmitResultAnswerRequest
            {
                QuestionId = question.Id,
                AnswerId = question.Answers.First(answer => answer.IsCorrect).Id,
            }],
        };

        var response = await client.PostAsJsonAsync("/api/results", request);
        var retryId = (await response.ShouldHaveStatus(HttpStatusCode.Created)).GetValue<int>();
        var retry = await client.GetAsync<ResultResponse>($"/api/results/{retryId}");
        Assert.NotEqual(originalId, retryId);
        Assert.Equal(originalId, retry.RetryOfResultId);
        Assert.Equal("Retry", retry.Source);
        Assert.False(retry.CanRetryMissed);
        Assert.Equal(original.Quiz.PublishedId, retry.Quiz.PublishedId);
        Assert.Equal(2, retry.Quiz.QuestionCount);
        Assert.True(missed.SetEquals(retry.Quiz.Questions.Select(item => item.Id)));
        Assert.Equal(1, retry.Score);
        Assert.Equal(2, retry.MaxScore);
        Assert.Equal(1, retry.UnansweredCount);
        Assert.Equal(original.Quiz.Completions, (await GetQuizAsync(quiz.Id)).Completions);
        var library = await client.GetAsync<PagingResult<ResultSummaryResponse>>("/api/results/mine");
        Assert.Contains(library.Items, row => row.Id == retryId && row.RetryOfResultId == originalId);
        Assert.Contains(library.Items, row => row.Id == originalId && row.MaxScore == 3
            && row.QuizId == quiz.Id && row.QuizTitle == quiz.Title);

        using var scope = api.Services.CreateScope();
        var results = scope.ServiceProvider.GetRequiredService<IResultRepository>();
        var best = await results.GetBestAsync(quiz.Id, student.Id, CancellationToken.None);
        Assert.NotNull(best);
        Assert.Equal(3, best.MaxScore);
        await scope.ServiceProvider.GetRequiredService<UpdateStudentAnalyticsFromResultJob>()
            .ExecuteResultAsync(retryId, student.Id, CancellationToken.None);
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.True(await db.Results.AnyAsync(row => row.Id == retryId && row.AnalyticsProcessed));

        request.RetryOfResultId = retryId;
        await (await client.PostAsJsonAsync("/api/results", request)).ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Retry_RejectsForeignResultsWrongPublicationAndAlreadyCorrectQuestions()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 2);
        var student = await api.CreateUserAsync();
        var client = api.Client(student);
        var originalId = await SubmitAsync(student, quiz, correct: 1);
        var original = await client.GetAsync<ResultResponse>($"/api/results/{originalId}");
        var correct = original.ResultAnswers.Single(answer => answer.IsCorrect == true);
        var request = new SubmitResultRequest
        {
            QuizId = quiz.Id,
            RetryOfResultId = originalId,
            TimeTaken = 5,
            ResultAnswers = [],
        };
        var other = api.Client(await api.CreateUserAsync());
        await (await other.PostAsJsonAsync("/api/results", request)).ShouldHaveStatus(HttpStatusCode.NotFound);
        request.PublishedId = int.MaxValue;
        await (await client.PostAsJsonAsync("/api/results", request)).ShouldHaveStatus(HttpStatusCode.BadRequest);
        request.PublishedId = original.Quiz.PublishedId;
        request.ResultAnswers.Add(new SubmitResultAnswerRequest { QuestionId = correct.QuestionId, AnswerId = correct.AnswerId });
        await (await client.PostAsJsonAsync("/api/results", request)).ShouldHaveStatus(HttpStatusCode.BadRequest);
        request.ResultAnswers.Clear();
        request.RetryOfResultId = await SubmitAsync(student, quiz, correct: 2);
        await (await client.PostAsJsonAsync("/api/results", request)).ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    #region Happy cases

    [Fact]
    public async Task Submit_ScoresOnTheServer()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 4);
        var taker = await api.CreateUserAsync();

        var resultId = await SubmitAsync(taker, quiz, correct: 3);
        var result = await api.Client(taker).GetAsync<ResultResponse>($"/api/results/{resultId}");

        Assert.Equal(3, result.Score);
        Assert.Equal(4, result.MaxScore);
        Assert.Equal(3, result.CorrectAnswersCount);
        Assert.Equal(1, result.IncorrectAnswersCount);
        Assert.Equal(0.75, result.PassRate, 3);
        Assert.Equal(taker.Id, result.UserId);
        Assert.Equal(42, result.TimeTaken);
        Assert.Equal(quiz.Id, result.Quiz.Id);
        Assert.Equal(4, result.Quiz.Questions.Count);
        Assert.Equal(4, result.ResultAnswers.Count);
        Assert.Equal(3, result.ResultAnswers.Count(answer => answer.IsCorrect == true));
    }

    [Fact]
    public async Task Submit_CountsTheCompletionOnTheQuiz()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var taker = await api.CreateUserAsync();

        var resultId = await SubmitAsync(taker, quiz, correct: 1);
        var result = await api.Client(taker).GetAsync<ResultResponse>($"/api/results/{resultId}");

        var after = await GetQuizAsync(quiz.Id);
        Assert.Equal(quiz.Completions + 1, result.Quiz.Completions);
        Assert.Equal(result.Quiz.Completions, after.Completions);
    }

    [Fact]
    public async Task Submit_ConcurrentAttemptsCountEveryCompletion()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var first = await api.CreateUserAsync();
        var second = await api.CreateUserAsync();

        await Task.WhenAll(SubmitAsync(first, quiz, correct: 1), SubmitAsync(second, quiz, correct: 2));

        var after = await GetQuizAsync(quiz.Id);
        Assert.Equal(quiz.Completions + 2, after.Completions);
    }

    [Theory]
    [InlineData(4, true)]  // 100%
    [InlineData(2, true)]  // 50% meets the 50% passing score
    [InlineData(1, false)] // 25%
    public async Task Submit_PassingScoreIsAPercentage(int correct, bool expectedPassed)
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 4); // passingScore = 50
        var taker = await api.CreateUserAsync();

        var resultId = await SubmitAsync(taker, quiz, correct);
        var result = await api.Client(taker).GetAsync<ResultResponse>($"/api/results/{resultId}");

        Assert.Equal(expectedPassed, result.IsPassed);
    }

    [Fact]
    public async Task GetById_Taker_ReturnsResult()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var taker = await api.CreateUserAsync();
        var resultId = await SubmitAsync(taker, quiz, correct: 1);

        var body = await api.Client(taker).GetAsync<ResultResponse>($"/api/results/{resultId}");

        Assert.Equal(resultId, body.Id);
        Assert.Equal(1, body.Score);
    }

    [Fact]
    public async Task GetMine_PagesOnlyOwnResults_NewestFirst()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var taker = await api.CreateUserAsync();
        var olderId = await SubmitAsync(taker, quiz, correct: 0);
        var newerId = await SubmitAsync(taker, quiz, correct: 2);
        await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 0);
        var client = api.Client(taker);

        var first = await client.GetAsync<PagingResult<ResultSummaryResponse>>("/api/results/mine?pageSize=1");
        var second = await client.GetAsync<PagingResult<ResultSummaryResponse>>("/api/results/mine?page=2&pageSize=1");
        var beyondLast = await client.GetAsync<PagingResult<ResultSummaryResponse>>("/api/results/mine?page=2147483647&pageSize=100");

        Assert.Equal(2, first.TotalCount);
        Assert.Equal(1, first.Page);
        Assert.Equal(1, first.PageSize);
        Assert.Equal(newerId, Assert.Single(first.Items).Id);
        Assert.Null(Assert.Single(first.Items).StudentDisplayName);
        Assert.Equal(2, second.Page);
        Assert.Equal(olderId, Assert.Single(second.Items).Id);
        Assert.Equal(2, beyondLast.TotalCount);
        Assert.Empty(beyondLast.Items);
    }

    [Fact]
    public async Task GetAll_Admin_PagesResultsAcrossUsers()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var olderId = await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 1);
        var student = await api.CreateUserAsync();
        var newerId = await SubmitAsync(student, quiz, correct: 2);
        var admin = api.Client(await api.CreateAdminAsync());

        var first = await admin.GetAsync<PagingResult<ResultSummaryResponse>>("/api/results?pageSize=1");
        var second = await admin.GetAsync<PagingResult<ResultSummaryResponse>>("/api/results?page=2&pageSize=1");

        Assert.True(first.TotalCount >= 2);
        Assert.Equal(first.TotalCount, second.TotalCount);
        Assert.Equal(newerId, Assert.Single(first.Items).Id);
        Assert.Equal(student.UserName, Assert.Single(first.Items).StudentDisplayName);
        Assert.Equal(olderId, Assert.Single(second.Items).Id);
    }

    [Fact]
    public async Task GetAll_Admin_FiltersBeforePagingAndSortsByScore()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var student = await api.CreateUserAsync();
        var high = await SubmitAsync(student, quiz, correct: 2);
        var low = await SubmitAsync(student, quiz, correct: 1);
        await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 2);
        var admin = api.Client(await api.CreateAdminAsync());
        var url = $"/api/results?search={Uri.EscapeDataString(student.UserName)}&pageSize=1";

        var all = await admin.GetAsync<PagingResult<ResultSummaryResponse>>("/api/results");
        var first = await admin.GetAsync<PagingResult<ResultSummaryResponse>>(url + "&source=Solo&sortBy=score");
        var ascending = await admin.GetAsync<PagingResult<ResultSummaryResponse>>(url + "&sortBy=score&isDescending=false");
        var other = await admin.GetAsync<PagingResult<ResultSummaryResponse>>(url + "&source=Assignment");

        Assert.True(all.TotalCount >= 3);
        Assert.Equal(2, first.TotalCount);
        Assert.Equal(high, Assert.Single(first.Items).Id);
        Assert.Equal(low, Assert.Single(ascending.Items).Id);
        Assert.Empty(other.Items);
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task GetById_OtherUser_ReturnsForbidden()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var resultId = await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 1);

        await api.Client(await api.CreateUserAsync()).GetJsonAsync($"/api/results/{resultId}", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetById_Admin_CanReadAnyResult()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var student = await api.CreateUserAsync();
        var resultId = await SubmitAsync(student, quiz, correct: 1);
        var url = $"/api/results/{resultId}";
        var admin = api.Client(await api.CreateAdminAsync());
        var body = await admin.GetAsync<ResultResponse>(url);

        Assert.Equal(resultId, body.Id);
        Assert.Equal(student.UserName, body.StudentDisplayName);
        var own = await api.Client(student).GetJsonAsync(url);
        Assert.False(own.AsObject().ContainsKey("studentDisplayName"));
    }

    [Fact]
    public async Task GetAll_RegularUser_ReturnsForbidden()
    {
        await api.Client(await api.CreateUserAsync()).GetJsonAsync("/api/results", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Submit_UnknownQuiz_ReturnsNotFound()
    {
        var response = await api.Client(await api.CreateUserAsync()).PostAsJsonAsync("/api/results",
            new { quizId = int.MaxValue, timeTaken = 1, resultAnswers = Array.Empty<object>() });

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GetById_Unknown_ReturnsNotFound()
    {
        await api.Client(await api.CreateUserAsync()).GetJsonAsync($"/api/results/{int.MaxValue}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GetById_LegacyGuidLink_ReturnsNotFound()
    {
        await api.Client(await api.CreateUserAsync()).GetJsonAsync(
            $"/api/results/{Guid.NewGuid()}", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Submit_Anonymous_ReturnsUnauthorized()
    {
        var response = await api.Client().PostAsJsonAsync("/api/results", new { quizId = "x", timeTaken = 1, resultAnswers = Array.Empty<object>() });

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    #endregion
    #region Validation cases

    [Theory]
    [InlineData("/api/results?page=0")]
    [InlineData("/api/results?pageSize=101")]
    [InlineData("/api/results/mine?page=0")]
    [InlineData("/api/results/mine?pageSize=101")]
    public async Task GetResults_InvalidPaging_ReturnsBadRequest(string url)
    {
        var client = api.Client(await api.CreateAdminAsync());

        await (await client.GetAsync(url)).ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    #endregion
}
