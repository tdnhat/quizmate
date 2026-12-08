using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

/// <summary>Error format and current-user resolution shared by every endpoint.</summary>
[Collection(ApiCollection.Name)]
public sealed class CrossCuttingTests(QuizMateApiFactory api)
{
    [Fact]
    public async Task Token_CarriesUserIdClaim()
    {
        var user = await api.CreateUserAsync();

        var token = new JwtSecurityTokenHandler().ReadJwtToken(user.Token);

        Assert.Equal(user.Id, token.Claims.Single(c => c.Type == JwtRegisteredClaimNames.NameId).Value);
    }

    [Fact]
    public async Task LegacyTokenWithoutUserId_StillIdentifiesTheUser()
    {
        var user = await api.CreateUserAsync();
        var client = api.Client();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", LegacyToken(user));

        var me = await client.GetJsonAsync("/api/auth/me");

        Assert.Equal(user.Id, me.Str("id"));
    }

    [Fact]
    public async Task UnhandledException_ReturnsProblemDetailsWithoutInternals_KnownIssue()
    {
        // page=0 makes a negative OFFSET, which PostgreSQL rejects. It should be a 400 once list
        // parameters are validated (Phase 5, with PagingResult).
        var response = await api.Client().GetAsync("/api/quizzes?page=0");

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = await response.ShouldHaveStatus(HttpStatusCode.InternalServerError);
        Assert.Equal(500, problem["status"]!.GetValue<int>());
        Assert.Null(problem["detail"]);
        Assert.False(string.IsNullOrEmpty(problem.Str("traceId")));
    }

    [Fact]
    public async Task DomainException_ReturnsProblemDetailsWithItsStatusAndMessage()
    {
        var response = await api.Client(await api.CreateUserAsync()).GetAsync("/api/quiz-sessions/join/nosuch");

        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = await response.ShouldHaveStatus(HttpStatusCode.NotFound);
        Assert.Equal(404, problem["status"]!.GetValue<int>());
        Assert.Equal("Session not found", problem.Str("detail"));
        Assert.False(string.IsNullOrEmpty(problem.Str("traceId")));
    }

    /// <summary>A token as issued before the user id claim was added: email, username and roles only.</summary>
    private string LegacyToken(TestUser user)
    {
        var config = api.Services.GetRequiredService<IConfiguration>();
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["JWT:SigningKey"]!));
        var descriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(new[]
            {
                new Claim(JwtRegisteredClaimNames.Email, user.Email),
                new Claim(JwtRegisteredClaimNames.GivenName, user.UserName),
                new Claim(ClaimTypes.Role, "User"),
            }),
            Expires = DateTime.UtcNow.AddHours(1),
            SigningCredentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha512Signature),
            Issuer = config["JWT:Issuer"],
            Audience = config["JWT:Audience"],
        };
        var handler = new JwtSecurityTokenHandler();
        return handler.WriteToken(handler.CreateToken(descriptor));
    }
}
