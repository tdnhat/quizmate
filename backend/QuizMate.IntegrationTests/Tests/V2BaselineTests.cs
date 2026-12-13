using System.Net;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuestionBank.Responses;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class V2BaselineTests(QuizMateApiFactory api)
{
    [Fact]
    public async Task GroupExam_StillUsesFirstCopyAfterRepublish()
    {
        var data = await V2Baseline.CreateAsync(api);
        Assert.NotNull(data.PublishedA);
        Assert.NotNull(data.PublishedB);
        Assert.NotEqual(data.PublishedA, data.PublishedB);
        Assert.NotEqual(data.GroupA, data.GroupB);
        using var teacher = api.Client(data.Owner);
        async Task<int> CountItemsAsync(int topicId)
        {
            var page = await teacher.GetAsync<PagingResult<QuestionBankItemResponse>>(
                $"/api/question-bank?scope=mine&subjectId={data.SubjectId}&topicId={topicId}");
            return page.TotalCount;
        }
        Assert.Equal(3, await CountItemsAsync(data.FullTopicId));
        Assert.Equal(1, await CountItemsAsync(data.SparseTopicId));

        using var student = api.Client(data.StudentA);
        var path = $"/api/assignments/{data.ExamId}/take";
        var take = await student.GetAsync<TakeQuizResponse>(path);
        Assert.Equal(data.PublishedA, take.PublishedId);
        Assert.Equal(6, take.Questions.Count);
        Assert.Equal(6, take.Questions.Select(q => q.QuestionType).Distinct().Count());
        using var excluded = api.Client(data.StudentB);
        using var response = await excluded.GetAsync(path);
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
