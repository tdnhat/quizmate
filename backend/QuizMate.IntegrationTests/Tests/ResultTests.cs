using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;
using QuizMate.Infrastructure.Data;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class ResultTests(QuizMateApiFactory api)
{
    /// <summary>Answers the first <paramref name="correct"/> questions right and the rest wrong.</summary>
    private async Task<ResultResponse> SubmitAsync(TestUser taker, QuizResponse quiz, int correct)
    {
        var answers = quiz.Questions.Select((question, i) => new SubmitResultAnswerRequest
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
        var result = await response.ShouldHaveStatus<ResultResponse>(HttpStatusCode.Created);
        Assert.Equal($"/api/results/{result.Id}", response.Headers.Location?.AbsolutePath);
        return result;
    }

    private Task<TakeQuizResponse> GetQuizAsync(int quizId) =>
        api.Client().GetAsync<TakeQuizResponse>($"/api/quizzes/{quizId}");

    #region Happy cases

    [Fact]
    public async Task Submit_ScoresOnTheServer()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync(), questionCount: 4);
        var taker = await api.CreateUserAsync();

        var result = await SubmitAsync(taker, quiz, correct: 3);

        Assert.Equal(3, result.Score);
        Assert.Equal(4, result.MaxScore);
        Assert.Equal(3, result.CorrectAnswersCount);
        Assert.Equal(1, result.IncorrectAnswersCount);
        Assert.Equal(0.75, result.PassRate, 3);
        Assert.Equal(taker.Id, result.AppUserId);
        Assert.Equal(42, result.TimeTaken);
        Assert.Equal(quiz.Id, result.Quiz.Id);
        Assert.Equal(4, result.Quiz.Questions.Count);
        Assert.Equal(4, result.ResultAnswers.Count);
        Assert.Equal(3, result.ResultAnswers.Count(answer => answer.IsCorrect));
    }

    [Fact]
    public async Task Submit_CountsTheCompletionOnTheQuiz()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());

        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 1);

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

        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, correct);

        Assert.Equal(expectedPassed, result.IsPassed);
    }

    [Fact]
    public async Task GetById_Taker_ReturnsResult()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var taker = await api.CreateUserAsync();
        var result = await SubmitAsync(taker, quiz, correct: 1);

        var body = await api.Client(taker).GetAsync<ResultResponse>($"/api/results/{result.Id}");

        Assert.Equal(result.Id, body.Id);
        Assert.Equal(result.Score, body.Score);
    }

    [Fact]
    public async Task GetMine_PagesOnlyOwnResults_NewestFirst()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var taker = await api.CreateUserAsync();
        var older = await SubmitAsync(taker, quiz, correct: 0);
        var newer = await SubmitAsync(taker, quiz, correct: 2);
        await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 0);
        var client = api.Client(taker);

        var first = await client.GetAsync<PagingResult<ResultResponse>>("/api/results/user?pageSize=1");
        var second = await client.GetAsync<PagingResult<ResultResponse>>("/api/results/user?page=2&pageSize=1");
        var beyondLast = await client.GetAsync<PagingResult<ResultResponse>>("/api/results/user?page=2147483647&pageSize=100");

        Assert.Equal(2, first.TotalCount);
        Assert.Equal(1, first.Page);
        Assert.Equal(1, first.PageSize);
        Assert.Equal(newer.Id, Assert.Single(first.Items).Id);
        Assert.Equal(2, second.Page);
        Assert.Equal(older.Id, Assert.Single(second.Items).Id);
        Assert.Equal(2, beyondLast.TotalCount);
        Assert.Empty(beyondLast.Items);
    }

    [Fact]
    public async Task GetAll_Admin_PagesResultsAcrossUsers()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var older = await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 1);
        var newer = await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 2);
        var admin = api.Client(await api.CreateAdminAsync());

        var first = await admin.GetAsync<PagingResult<ResultResponse>>("/api/results?pageSize=1");
        var second = await admin.GetAsync<PagingResult<ResultResponse>>("/api/results?page=2&pageSize=1");

        Assert.True(first.TotalCount >= 2);
        Assert.Equal(first.TotalCount, second.TotalCount);
        Assert.Equal(newer.Id, Assert.Single(first.Items).Id);
        Assert.Equal(older.Id, Assert.Single(second.Items).Id);
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task Submit_WhenCompletionUpdateFails_RollsBackResult()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var quizId = quiz.Id;
        var taker = api.Client(await api.CreateUserAsync());

        await using (var scope = api.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            // PostgreSQL rejects an integer increment past this value.
            await db.Quizzes.Where(q => q.Id == quizId)
                .ExecuteUpdateAsync(update => update.SetProperty(q => q.Completions, int.MaxValue));
        }

        var response = await taker.PostAsJsonAsync("/api/results", new
        {
            quizId,
            timeTaken = 1,
            resultAnswers = Array.Empty<object>(),
        });

        await response.ShouldHaveStatus(HttpStatusCode.InternalServerError);
        Assert.Empty((await taker.GetAsync<PagingResult<ResultResponse>>("/api/results/user")).Items);
        Assert.Equal(int.MaxValue, (await GetQuizAsync(quizId)).Completions);
    }

    [Fact]
    public async Task GetById_OtherUser_ReturnsForbidden()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 1);

        await api.Client(await api.CreateUserAsync()).GetJsonAsync($"/api/results/{result.Id}", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetById_Admin_CanReadAnyResult()
    {
        var quiz = await api.CreateQuizAsync(await api.CreateUserAsync());
        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, correct: 1);

        var body = await api.Client(await api.CreateAdminAsync()).GetAsync<ResultResponse>($"/api/results/{result.Id}");

        Assert.Equal(result.Id, body.Id);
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
    [InlineData("/api/results/user?page=0")]
    [InlineData("/api/results/user?pageSize=101")]
    public async Task GetResults_InvalidPaging_ReturnsBadRequest(string url)
    {
        var client = api.Client(await api.CreateAdminAsync());

        await (await client.GetAsync(url)).ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    #endregion
}
