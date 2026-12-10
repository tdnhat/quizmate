using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuizReviews.Requests;
using QuizMate.Contracts.QuizReviews.Responses;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Infrastructure.Data;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

/// <summary>
/// The reference feature: <c>/api/quizzes/{quizId}/reviews</c> end to end, from HTTP to PostgreSQL, including the
/// quiz rating that queries compute from the reviews.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class QuizReviewTests(QuizMateApiFactory api)
{
    private static string ReviewsUrl(int quizId) => $"/api/quizzes/{quizId}/reviews";

    private static string ReviewUrl(int quizId, int reviewId) => $"/api/quizzes/{quizId}/reviews/{reviewId}";

    /// <summary>A public quiz and a user who completed it.</summary>
    private async Task<(int QuizId, TestUser Owner, TestUser Reviewer)> CreateCompletedQuizAsync()
    {
        var owner = await api.CreateUserAsync("owner");
        var quizId = (await api.CreateQuizAsync(owner)).Id;
        var reviewer = await api.CreateUserAsync("reviewer");
        await CompleteQuizAsync(reviewer, quizId);
        return (quizId, owner, reviewer);
    }

    private async Task CompleteQuizAsync(TestUser user, int quizId)
    {
        var response = await api.Client(user).PostAsJsonAsync("/api/results", new { quizId, timeTaken = 30, resultAnswers = Array.Empty<object>() });
        await response.ShouldHaveStatus(HttpStatusCode.Created);
    }

    private Task<HttpResponseMessage> PostReviewAsync(TestUser? user, int quizId, int rating, string? comment = null) =>
        api.Client(user).PostAsJsonAsync(ReviewsUrl(quizId), new SubmitQuizReviewRequest { Rating = rating, Comment = comment });

    private async Task<int> SubmitReviewAsync(TestUser user, int quizId, int rating, string? comment = null)
    {
        var response = await PostReviewAsync(user, quizId, rating, comment);
        return await response.ShouldHaveStatus<int>(HttpStatusCode.Created);
    }

    private async Task<double> GetQuizRatingAsync(int quizId) =>
        (await api.Client().GetFromJsonAsync<TakeQuizResponse>($"/api/quizzes/{quizId}"))!.Rating;

    private async Task<List<QuizReview>> GetStoredReviewsAsync(int quizId)
    {
        using var scope = api.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        return await context.Set<QuizReview>().AsNoTracking().Where(review => review.QuizId == quizId).ToListAsync();
    }

    #region Happy cases

    [Fact]
    public async Task Submit_CompletedQuiz_StoresReviewAndUpdatesQuizRating()
    {
        var (quizId, _, reviewer) = await CreateCompletedQuizAsync();

        var response = await PostReviewAsync(reviewer, quizId, 4, "  Clear questions.  ");

        var reviewId = (await response.ShouldHaveStatus(HttpStatusCode.Created)).GetValue<int>();
        var url = ReviewUrl(quizId, reviewId);
        Assert.Equal(url, response.Headers.Location?.AbsolutePath);
        var review = await api.Client().GetAsync<QuizReviewResponse>(url);
        Assert.Equal(quizId, review.QuizId);
        Assert.Equal(reviewer.Id, review.AuthorId);
        Assert.Equal(reviewer.UserName, review.AuthorDisplayName);
        Assert.Equal(4, review.Rating);
        Assert.Equal("Clear questions.", review.Comment);
        Assert.Null(review.UpdatedAt);

        var stored = Assert.Single(await GetStoredReviewsAsync(quizId));
        Assert.Equal(reviewId, stored.Id);
        Assert.Equal("Clear questions.", stored.Comment);
        Assert.Equal(4, await GetQuizRatingAsync(quizId));
    }

    [Fact]
    public async Task Submit_WhitespaceComment_StoresNoComment()
    {
        var (quizId, _, reviewer) = await CreateCompletedQuizAsync();

        var reviewId = await SubmitReviewAsync(reviewer, quizId, 5, "   ");
        var review = await api.Client().GetAsync<QuizReviewResponse>(ReviewUrl(quizId, reviewId));

        Assert.Null(review.Comment);
    }

    [Fact]
    public async Task Update_Author_ReplacesReviewAndRecalculatesQuizRating()
    {
        var (quizId, _, reviewer) = await CreateCompletedQuizAsync();
        var reviewId = await SubmitReviewAsync(reviewer, quizId, 2, "Too hard");
        var url = ReviewUrl(quizId, reviewId);
        var client = api.Client(reviewer);

        var response = await client.PutAsJsonAsync(url,
            new UpdateQuizReviewRequest { Rating = 5, Comment = "Fair after a second try" });

        Assert.Equal(reviewId, (await response.ShouldHaveStatus(HttpStatusCode.OK)).GetValue<int>());
        var updated = await client.GetAsync<QuizReviewResponse>(url);
        Assert.Equal(5, updated.Rating);
        Assert.Equal("Fair after a second try", updated.Comment);
        Assert.NotNull(updated.UpdatedAt);
        Assert.Equal(5, await GetQuizRatingAsync(quizId));
    }

    [Fact]
    public async Task Delete_Author_RemovesReviewAndResetsQuizRating()
    {
        var (quizId, _, reviewer) = await CreateCompletedQuizAsync();
        var reviewId = await SubmitReviewAsync(reviewer, quizId, 3);

        var response = await api.Client(reviewer).DeleteAsync(ReviewUrl(quizId, reviewId));

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        Assert.Empty(await GetStoredReviewsAsync(quizId));
        Assert.Equal(0, await GetQuizRatingAsync(quizId));
    }

    [Fact]
    public async Task Delete_Admin_RemovesAnotherUsersReview()
    {
        var (quizId, _, reviewer) = await CreateCompletedQuizAsync();
        var reviewId = await SubmitReviewAsync(reviewer, quizId, 1);
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).DeleteAsync(ReviewUrl(quizId, reviewId));

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        Assert.Empty(await GetStoredReviewsAsync(quizId));
    }

    [Fact]
    public async Task DeleteQuiz_ReviewedQuiz_RemovesItsReviews()
    {
        var (quizId, owner, reviewer) = await CreateCompletedQuizAsync();
        await SubmitReviewAsync(reviewer, quizId, 4);

        var response = await api.Client(owner).DeleteAsync($"/api/quizzes/{quizId}");

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        Assert.Empty(await GetStoredReviewsAsync(quizId));
    }

    [Fact]
    public async Task List_Anonymous_ReturnsNewestFirstInPages()
    {
        var (quizId, _, firstReviewer) = await CreateCompletedQuizAsync();
        var secondReviewer = await api.CreateUserAsync("reviewer");
        await CompleteQuizAsync(secondReviewer, quizId);
        var firstReviewId = await SubmitReviewAsync(firstReviewer, quizId, 4);
        var secondReviewId = await SubmitReviewAsync(secondReviewer, quizId, 2);

        var page1 = await api.Client().GetFromJsonAsync<PagingResult<QuizReviewResponse>>($"{ReviewsUrl(quizId)}?page=1&pageSize=1");
        var page2 = await api.Client().GetFromJsonAsync<PagingResult<QuizReviewResponse>>($"{ReviewsUrl(quizId)}?page=2&pageSize=1");

        Assert.Equal(2, page1!.TotalCount);
        Assert.Equal(1, page1.PageSize);
        Assert.Equal(secondReviewId, Assert.Single(page1.Items).Id);
        Assert.Equal(firstReviewId, Assert.Single(page2!.Items).Id);
    }

    [Fact]
    public async Task GetById_Anonymous_ReturnsReview()
    {
        var (quizId, _, reviewer) = await CreateCompletedQuizAsync();
        var reviewId = await SubmitReviewAsync(reviewer, quizId, 4, "Nice");

        var found = await api.Client().GetFromJsonAsync<QuizReviewResponse>(ReviewUrl(quizId, reviewId));

        Assert.Equal(reviewId, found!.Id);
        Assert.Equal("Nice", found.Comment);
    }

    [Fact]
    public async Task Summary_ReviewedQuiz_ReturnsAverageCountAndEveryRating()
    {
        var (quizId, _, firstReviewer) = await CreateCompletedQuizAsync();
        var secondReviewer = await api.CreateUserAsync("reviewer");
        await CompleteQuizAsync(secondReviewer, quizId);
        await SubmitReviewAsync(firstReviewer, quizId, 5);
        await SubmitReviewAsync(secondReviewer, quizId, 2);

        var summary = await api.Client().GetFromJsonAsync<GetQuizReviewSummaryResponse>($"{ReviewsUrl(quizId)}/summary");

        Assert.Equal(quizId, summary!.QuizId);
        Assert.Equal(2, summary.ReviewCount);
        Assert.Equal(3.5, summary.AverageRating);
        Assert.Equal([1, 2, 3, 4, 5], summary.RatingCounts.Select(count => count.Rating));
        Assert.Equal([0, 1, 0, 0, 1], summary.RatingCounts.Select(count => count.Count));
        Assert.Equal(summary.AverageRating, await GetQuizRatingAsync(quizId));
    }

    [Fact]
    public async Task Summary_QuizWithoutReviews_ReturnsZeroes()
    {
        var (quizId, _, _) = await CreateCompletedQuizAsync();

        var summary = await api.Client().GetFromJsonAsync<GetQuizReviewSummaryResponse>($"{ReviewsUrl(quizId)}/summary");

        Assert.Equal(0, summary!.ReviewCount);
        Assert.Equal(0, summary.AverageRating);
        Assert.All(summary.RatingCounts, count => Assert.Equal(0, count.Count));
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task Submit_Anonymous_ReturnsUnauthorized()
    {
        var (quizId, _, _) = await CreateCompletedQuizAsync();

        await (await PostReviewAsync(null, quizId, 4)).ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Submit_QuizNotCompleted_ReturnsForbidden()
    {
        var (quizId, _, _) = await CreateCompletedQuizAsync();
        var stranger = await api.CreateUserAsync();

        await (await PostReviewAsync(stranger, quizId, 4)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.Empty(await GetStoredReviewsAsync(quizId));
    }

    [Fact]
    public async Task Submit_OwnQuiz_ReturnsForbidden()
    {
        var (quizId, owner, _) = await CreateCompletedQuizAsync();
        await CompleteQuizAsync(owner, quizId);

        await (await PostReviewAsync(owner, quizId, 5)).ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Submit_AlreadyReviewed_ReturnsConflict()
    {
        var (quizId, _, reviewer) = await CreateCompletedQuizAsync();
        await SubmitReviewAsync(reviewer, quizId, 4);

        await (await PostReviewAsync(reviewer, quizId, 1)).ShouldHaveStatus(HttpStatusCode.Conflict);
        Assert.Equal(4, Assert.Single(await GetStoredReviewsAsync(quizId)).Rating);
    }

    [Fact]
    public async Task Submit_ConcurrentDuplicates_StoresOneReview()
    {
        var (quizId, _, reviewer) = await CreateCompletedQuizAsync();

        var responses = await Task.WhenAll(Enumerable.Range(0, 4).Select(_ => PostReviewAsync(reviewer, quizId, 3)));

        Assert.Equal(1, responses.Count(response => response.StatusCode == HttpStatusCode.Created));
        Assert.All(responses.Where(response => response.StatusCode != HttpStatusCode.Created),
            response => Assert.Equal(HttpStatusCode.Conflict, response.StatusCode));
        Assert.Single(await GetStoredReviewsAsync(quizId));
    }

    [Fact]
    public async Task Submit_ConcurrentReviewers_QuizRatingIncludesEveryReview()
    {
        var (quizId, _, firstReviewer) = await CreateCompletedQuizAsync();
        var reviewers = new List<TestUser> { firstReviewer };
        for (var i = 0; i < 4; i++)
        {
            var reviewer = await api.CreateUserAsync("reviewer");
            await CompleteQuizAsync(reviewer, quizId);
            reviewers.Add(reviewer);
        }

        var responses = await Task.WhenAll(reviewers.Select((reviewer, i) => PostReviewAsync(reviewer, quizId, rating: i + 1)));

        Assert.All(responses, response => Assert.Equal(HttpStatusCode.Created, response.StatusCode));
        Assert.Equal(3, await GetQuizRatingAsync(quizId));
    }

    [Fact]
    public async Task Submit_PrivateQuizOfAnotherUser_ReturnsNotFound()
    {
        var owner = await api.CreateUserAsync("owner");
        var quizId = (await api.CreateQuizAsync(owner, isPublic: false)).Id;

        await (await PostReviewAsync(await api.CreateUserAsync(), quizId, 4)).ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Submit_UnknownQuiz_ReturnsNotFound()
    {
        await (await PostReviewAsync(await api.CreateUserAsync(), int.MaxValue, 4)).ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Update_OtherUser_ReturnsForbidden()
    {
        var (quizId, _, reviewer) = await CreateCompletedQuizAsync();
        var reviewId = await SubmitReviewAsync(reviewer, quizId, 4);
        var admin = await api.CreateAdminAsync();

        var response = await api.Client(admin).PutAsJsonAsync(ReviewUrl(quizId, reviewId), new UpdateQuizReviewRequest { Rating = 1 });

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.Equal(4, Assert.Single(await GetStoredReviewsAsync(quizId)).Rating);
    }

    [Fact]
    public async Task Update_ReviewOfAnotherQuiz_ReturnsNotFound()
    {
        var (quizId, _, reviewer) = await CreateCompletedQuizAsync();
        var reviewId = await SubmitReviewAsync(reviewer, quizId, 4);
        var (otherQuizId, _, _) = await CreateCompletedQuizAsync();

        var response = await api.Client(reviewer).PutAsJsonAsync(ReviewUrl(otherQuizId, reviewId), new UpdateQuizReviewRequest { Rating = 1 });

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Delete_OtherUser_ReturnsForbidden()
    {
        var (quizId, owner, reviewer) = await CreateCompletedQuizAsync();
        var reviewId = await SubmitReviewAsync(reviewer, quizId, 4);

        await (await api.Client(owner).DeleteAsync(ReviewUrl(quizId, reviewId))).ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.Single(await GetStoredReviewsAsync(quizId));
    }

    [Fact]
    public async Task Delete_UnknownReview_ReturnsNotFound()
    {
        var (quizId, _, reviewer) = await CreateCompletedQuizAsync();

        await (await api.Client(reviewer).DeleteAsync(ReviewUrl(quizId, int.MaxValue))).ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task List_PrivateQuizAnonymous_ReturnsNotFound()
    {
        var quizId = (await api.CreateQuizAsync(await api.CreateUserAsync("owner"), isPublic: false)).Id;

        await api.Client().GetJsonAsync(ReviewsUrl(quizId), HttpStatusCode.NotFound);
        await api.Client().GetJsonAsync($"{ReviewsUrl(quizId)}/summary", HttpStatusCode.NotFound);
    }

    #endregion

    #region Validation cases

    [Theory]
    [InlineData(0)]
    [InlineData(6)]
    public async Task Submit_RatingOutOfRange_ReturnsValidationProblem(int rating)
    {
        var (quizId, _, reviewer) = await CreateCompletedQuizAsync();

        var body = await (await PostReviewAsync(reviewer, quizId, rating)).ShouldHaveStatus(HttpStatusCode.BadRequest);

        Assert.NotNull(body["errors"]?["Rating"]);
        Assert.Empty(await GetStoredReviewsAsync(quizId));
    }

    [Fact]
    public async Task Submit_CommentTooLong_ReturnsValidationProblem()
    {
        var (quizId, _, reviewer) = await CreateCompletedQuizAsync();

        var body = await (await PostReviewAsync(reviewer, quizId, 4, new string('a', 1001))).ShouldHaveStatus(HttpStatusCode.BadRequest);

        Assert.NotNull(body["errors"]?["Comment"]);
    }

    [Theory]
    [InlineData("page=0")]
    [InlineData("pageSize=101")]
    public async Task List_InvalidPaging_ReturnsValidationProblem(string query)
    {
        var (quizId, _, _) = await CreateCompletedQuizAsync();

        await api.Client().GetJsonAsync($"{ReviewsUrl(quizId)}?{query}", HttpStatusCode.BadRequest);
    }

    #endregion
}
