using System.Net;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class HealthTests(QuizMateApiFactory api)
{
    [Fact]
    public async Task Readiness_Anonymous_ReturnsConfiguredRevisionWithoutCaching()
    {
        var response = await api.Client().GetAsync("/health/ready");
        var body = await response.ShouldHaveStatus(HttpStatusCode.OK);

        Assert.Equal("integration-test", body.Str("revision"));
        Assert.True(response.Headers.CacheControl?.NoStore == true);
    }
}
