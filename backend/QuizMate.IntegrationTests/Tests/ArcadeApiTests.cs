using System.Net;
using System.Net.Http.Json;
using QuizMate.Contracts.Arcade;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Domain.Enums;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class ArcadeApiTests(QuizMateApiFactory api)
{
    [Fact]
    public async Task PracticeProtectsSolutionsAndKeepsFirstPassSeparateFromRetry()
    {
        var admin = api.Client(await api.CreateAdminAsync());
        var student = api.Client(await api.CreateUserAsync("player", PersonaType.Student));
        var other = api.Client(await api.CreateUserAsync("other", PersonaType.Student));
        var topic = await (await admin.PostAsJsonAsync("/api/topics", new CreateTopicRequest
        {
            SubjectId = TestApi.SeededSubjectId,
            Name = $"Arcade {Guid.NewGuid():N}"
        })).ShouldHaveStatus<int>(HttpStatusCode.Created);

        var batch = new ImportArcadeRequest(topic, Enumerable.Range(0, 8).Select(i =>
            new ArcadeContentRequest($"item-{i}", 1, i % 2 == 0 ? "odd" : "recall",
                $"Pick the even number in set {i}.", ["2", "3", "5"], 1, [], [[0]], "Two is even.")).ToArray());
        const string import = "/api/arcade/challenges/import";
        await (await student.PostAsJsonAsync(import, batch)).ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.Equal(8, await (await admin.PostAsJsonAsync(import, batch)).ShouldHaveStatus<int>(HttpStatusCode.OK));

        var details = $"/api/arcade/topics/{topic}";
        Assert.Equal(8, (await student.GetAsync<ArcadeTopicResponse>(details)).ChallengeCount);
        var id = await (await student.PostAsJsonAsync("/api/arcade/sessions", new StartArcadeRequest(topic, false)))
            .ShouldHaveStatus<int>(HttpStatusCode.OK);
        var url = $"/api/arcade/sessions/{id}";
        Assert.Equal(id, (await student.GetAsync<ArcadeTopicResponse>(details)).ActiveSessionId);
        await other.GetJsonAsync(url, HttpStatusCode.NotFound);
        var raw = (await student.GetJsonAsync(url)).ToJsonString();
        Assert.DoesNotContain("Two is even.", raw);
        Assert.DoesNotContain("accepted", raw);
        Assert.All((await student.GetAsync<ArcadeSessionResponse>(url)).Items, item => Assert.Null(item.Feedback));

        var first = new CheckArcadeRequest(0, Guid.NewGuid(), [1]);
        await (await other.PostAsJsonAsync(url + "/answers", first)).ShouldHaveStatus(HttpStatusCode.NotFound);
        async Task<ArcadeFeedbackResponse> Check(CheckArcadeRequest request) =>
            await (await student.PostAsJsonAsync(url + "/answers", request))
                .ShouldHaveStatus<ArcadeFeedbackResponse>(HttpStatusCode.OK);

        var duplicates = await Task.WhenAll(Check(first), Check(first));
        Assert.All(duplicates, feedback => Assert.False(feedback.Correct));
        Assert.Equal(1, (await student.GetAsync<ArcadeTopicResponse>(details)).ReviewCount);
        await (await student.PostAsJsonAsync(url + "/answers", first with { Answer = [0] }))
            .ShouldHaveStatus(HttpStatusCode.Conflict);
        for (var position = 1; position < 8; position++)
            Assert.True((await Check(new(position, Guid.NewGuid(), [0]))).Correct);

        await (await student.PostAsync(url + "/retry", null)).ShouldHaveStatus(HttpStatusCode.OK);
        Assert.Equal(9, (await student.GetAsync<ArcadeSessionResponse>(url)).Items.Length);
        Assert.True((await Check(new(8, Guid.NewGuid(), [0]))).Correct);
        await (await student.PostAsync(url + "/finish", null)).ShouldHaveStatus(HttpStatusCode.OK);
        var summary = await student.GetAsync<ArcadeSummaryResponse>(url + "/summary");
        Assert.Equal((8, 7, 1, 0), (summary.Total, summary.FirstCorrect, summary.Corrected, summary.Remaining));
        Assert.Single(summary.Mistakes);
        Assert.Equal([0], summary.CorrectedPositions);
        var finished = await student.GetAsync<ArcadeTopicResponse>(details);
        Assert.Equal((0, (int?)null), (finished.ReviewCount, finished.ActiveSessionId));
        var history = $"/api/arcade/history?topicId={topic}";
        Assert.Equal(id, Assert.Single((await student.GetAsync<PagingResult<ArcadeHistoryResponse>>(history)).Items).Id);
        Assert.Empty((await other.GetAsync<PagingResult<ArcadeHistoryResponse>>(history)).Items);
    }
}
