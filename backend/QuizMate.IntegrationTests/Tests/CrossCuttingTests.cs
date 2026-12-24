using System.Collections.Concurrent;
using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.SignalR;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.IdentityModel.Tokens;
using QuizMate.Api.Hubs;
using QuizMate.Infrastructure.Http;
using QuizMate.Infrastructure.Services;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

/// <summary>Error format and current-user resolution shared by every endpoint.</summary>
[Collection(ApiCollection.Name)]
public sealed class CrossCuttingTests(QuizMateApiFactory api)
{
    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task RedisConsumers_ShutdownCleanly_InEitherResolutionOrder(bool cacheFirst)
    {
        await using var host = api.WithWebHostBuilder(_ => { });
        var key = $"shutdown-{Guid.NewGuid():N}";

        async Task ReadCacheAsync()
        {
            var cache = host.Services.GetRequiredService<IDistributedCache>();
            Assert.Null(await cache.GetAsync(key));
        }

        if (cacheFirst)
        {
            await ReadCacheAsync();
        }

        var hub = host.Services.GetRequiredService<IHubContext<WebSocketHub>>();
        await hub.Clients.Group(key).SendAsync("Probe");

        if (!cacheFirst)
        {
            await ReadCacheAsync();
        }

        // Disposing the real host must also unsubscribe SignalR after the cache has been used.
    }

    [Fact]
    public async Task Token_CarriesUserIdClaim()
    {
        var user = await api.CreateUserAsync();

        var token = new JwtSecurityTokenHandler().ReadJwtToken(user.Token);

        Assert.Equal(user.Id.ToString(System.Globalization.CultureInfo.InvariantCulture), token.Claims.Single(c => c.Type == JwtRegisteredClaimNames.NameId).Value);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("83d7b54f-9397-4bd4-8e1f-994c5e80301d")]
    [InlineData("123")]
    public async Task LegacyToken_ReturnsUnauthorized(string? legacyId)
    {
        var user = await api.CreateUserAsync();
        var client = api.Client();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", LegacyToken(user, legacyId));

        await client.GetJsonAsync("/api/auth/me", HttpStatusCode.Unauthorized);
    }

    [Theory]
    [InlineData("page=0", "Page")]
    [InlineData("pageSize=0", "PageSize")]
    [InlineData("pageSize=101", "PageSize")]
    public async Task QuizListing_InvalidPaginationReturnsValidationProblemDetails(string query, string field)
    {
        var response = await api.Client().GetAsync($"/api/quizzes?{query}");

        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.Equal(400, problem.Int("status"));
        Assert.Contains(problem["errors"]!.AsObject(),
            error => string.Equals(error.Key, field, StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public async Task DomainException_ReturnsProblemDetailsWithItsStatusAndMessage()
    {
        var response = await api.Client(await api.CreateUserAsync()).GetAsync("/api/quiz-sessions/by-join-code/nosuch");

        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = await response.ShouldHaveStatus(HttpStatusCode.NotFound);
        Assert.Equal(404, problem["status"]!.GetValue<int>());
        Assert.Equal("Session not found", problem.Str("detail"));
        Assert.False(string.IsNullOrEmpty(problem.Str("traceId")));
    }

    /// <summary>A token issued before the integer ID cutover.</summary>
    private string LegacyToken(TestUser user, string? legacyId)
    {
        var config = api.Services.GetRequiredService<IConfiguration>();
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["JWT:SigningKey"]!));
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(JwtRegisteredClaimNames.GivenName, user.UserName),
            new(ClaimTypes.Role, "User"),
        };
        if (legacyId != null)
        {
            claims.Add(new Claim(JwtRegisteredClaimNames.NameId, legacyId));
        }
        var descriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(claims),
            Expires = DateTime.UtcNow.AddHours(1),
            SigningCredentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha512Signature),
            Issuer = config["JWT:Issuer"],
            Audience = config["JWT:Audience"],
        };
        var handler = new JwtSecurityTokenHandler();
        return handler.WriteToken(handler.CreateToken(descriptor));
    }
}
