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
    public async Task BeachCheckpointPreservesSolvedSitesInAnyOrder()
    {
        const string url = "/api/arcade/treasure-island";
        var student = api.Client(await api.CreateUserAsync("beach", PersonaType.Student));
        var initial = await student.GetAsync<TreasureProgressDto>(url);
        var run = new TreasureCheckpoint(0, 2, [0, 0, 1], [2, 0]);
        foreach (int[] invalid in new int[][] { [2], [2, 2], [0, 3] })
        {
            var bad = initial with { Run = run with { Solved = invalid } };
            Assert.Equal(HttpStatusCode.BadRequest, (await student.PutAsJsonAsync(url, bad)).StatusCode);
        }
        var response = await student.PutAsJsonAsync(url, initial with { Run = run });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var saved = await student.GetAsync<TreasureProgressDto>(url);
        Assert.Equal(run.Solved, saved.Run!.Solved);
    }

    [Fact]
    public async Task TreasureSaveIsPrivateAndRejectsStaleWrites()
    {
        const string url = "/api/arcade/treasure-island";
        var student = api.Client(await api.CreateUserAsync("sailor", PersonaType.Student));
        var other = api.Client(await api.CreateUserAsync("explorer", PersonaType.Student));
        var initial = await student.GetAsync<TreasureProgressDto>(url);
        Assert.Equal(0, initial.Version);
        var save = initial with
        {
            Stars = [3, 0, 0, 0, 0], Coins = [[0, 1, 2], [1], [], [], []],
            Run = new TreasureCheckpoint(1, 2, [0, 1, 0])
        };
        var writes = await Task.WhenAll(student.PutAsJsonAsync(url, save), student.PutAsJsonAsync(url, save));
        Assert.Single(writes, r => r.StatusCode == HttpStatusCode.OK);
        Assert.Single(writes, r => r.StatusCode == HttpStatusCode.Conflict);
        var saved = await student.GetAsync<TreasureProgressDto>(url);
        Assert.Equal(1, saved.Version);
        Assert.Equal(2, saved.Run!.Stage);
        Assert.Equal(save.Coins[1], saved.Coins[1]);
        Assert.Equal(0, (await other.GetAsync<TreasureProgressDto>(url)).Version);
        var invalid = saved with { Run = new TreasureCheckpoint(4, 0, [0, 0, 0]) };
        Assert.Equal(HttpStatusCode.BadRequest, (await student.PutAsJsonAsync(url, invalid)).StatusCode);
        Assert.Equal(2, await (await student.PutAsJsonAsync(url, initial with { Version = 1 }))
            .ShouldHaveStatus<int>(HttpStatusCode.OK));
    }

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
                $"Pick the even number in set {i}.", ["2", "3", "5", "7"], 1, [], [[0]], "Two is even.",
                i % 2 == 0 ? "treasure-island" : null)).ToArray());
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
        var turns = (await student.GetAsync<ArcadeSessionResponse>(url)).Items;
        Assert.Equal(9, turns.Length);
        Assert.Equal("treasure-island", turns[0].Scene);
        Assert.Null(turns[1].Scene);
        Assert.Equal(turns[0].Scene, turns[8].Scene);
        Assert.Null(turns[8].Feedback);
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
