using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Hangfire;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Account.Commands.Auth;
using QuizMate.Application.Account.Jobs;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Infrastructure.Data;
using QuizMate.Infrastructure.Services;
using SkiaSharp;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class AuthTests(QuizMateApiFactory api)
{
    #region Happy cases

    [Fact]
    public async Task Register_ValidRequest_ReturnsTokenForNewUser()
    {
        var password = "Pw-register1Aa1!";
        var email = $"reg{Guid.NewGuid():N}@example.test";

        var response = await api.Client().PostAsJsonAsync("/api/auth/register", new
        {
            username = $"reg{Guid.NewGuid():N}"[..20],
            email,
            password,
            confirmPassword = password,
        });

        var body = await response.ShouldHaveStatus(HttpStatusCode.OK);
        Assert.Equal(email, body.Str("email"));
        Assert.False(string.IsNullOrEmpty(body.Str("token")));
    }

    [Fact]
    public async Task Login_ValidCredentials_ReturnsProfileTokenWithDefaultStudentPersona()
    {
        var user = await api.CreateUserAsync();

        var response = await api.Client().PostAsJsonAsync("/api/auth/login", new { email = user.Email, password = user.Password });

        var body = await response.ShouldHaveStatus(HttpStatusCode.OK);
        Assert.Equal(user.Id, body.Int("id"));
        Assert.Equal("vi-VN", body.Str("preferredLocale"));
        Assert.Equal(TestApi.SeededCurriculumId, body["studentProfile"]!.Int("curriculumId"));
        // Registering without personas makes the account a Student; every account also keeps the User role.
        Assert.Equal("Student", body.Str("role"));
        var roles = new JwtSecurityTokenHandler().ReadJwtToken(body.Str("token")).Claims
            .Where(c => c.Type == "role").Select(c => c.Value).Order();
        Assert.Equal(new[] { "Student", "User" }, roles);
    }

    [Fact]
    public async Task Register_UnknownGrade_RejectsInvalidProfile()
    {
        var name = $"reg{Guid.NewGuid():N}"[..20];
        var response = await api.Client().PostAsJsonAsync("/api/auth/register", new
        {
            username = name,
            email = $"{name}@example.test",
            password = "Pw-register1Aa1!",
            confirmPassword = "Pw-register1Aa1!",
            studentProfile = new { gradeId = int.MaxValue },
        });

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Me_WithToken_ReturnsCurrentUser()
    {
        var user = await api.CreateUserAsync();

        var body = await api.Client(user).GetJsonAsync("/api/auth/me");

        Assert.Equal(user.Id, body.Int("id"));
        Assert.Equal(user.Email, body.Str("email"));
        Assert.Equal(user.UserName, body.Str("userName"));
    }

    [Fact]
    public async Task UpdateProfile_DisplayName_ReturnsIdAndPersistsProfile()
    {
        var user = await api.CreateUserAsync();
        var client = api.Client(user);

        var response = await client.PutAsJsonAsync("/api/auth/me", new { displayName = "Quiz Master" });

        var body = await response.ShouldHaveStatus(HttpStatusCode.OK);
        Assert.Equal(user.Id, body.GetValue<int>());
        Assert.Equal("Quiz Master", (await client.GetJsonAsync("/api/auth/me")).Str("displayName"));
    }

    [Fact]
    public async Task ChangePassword_ValidRequest_RevokesOldTokensAndReturnsFreshOne()
    {
        var user = await api.CreateUserAsync();
        const string newPassword = "Pw-changed1Aa1!";

        // A second session (another device) signed in before the change.
        var otherSession = await api.LoginAsync(user.Email, user.Password);
        var client = api.Client(user);
        Assert.Equal(user.Id, (await client.GetJsonAsync("/api/auth/me")).Int("id"));

        var response = await client.PostAsJsonAsync("/api/auth/me/change-password", new
        {
            currentPassword = user.Password,
            newPassword,
            confirmPassword = newPassword,
        });

        var body = await response.ShouldHaveStatus(HttpStatusCode.OK);
        Assert.Equal(user.Id, body.Int("id"));
        var freshToken = body.Str("token");
        Assert.False(string.IsNullOrEmpty(freshToken));

        await client.GetJsonAsync("/api/auth/me", HttpStatusCode.Unauthorized);
        await api.Client(otherSession).GetJsonAsync("/api/auth/me", HttpStatusCode.Unauthorized);
        Assert.Equal(user.Id, (await api.Client(user with { Token = freshToken }).GetJsonAsync("/api/auth/me")).Int("id"));

        await api.LoginAsync(user.Email, newPassword);
        var oldLogin = await api.Client().PostAsJsonAsync("/api/auth/login", new { email = user.Email, password = user.Password });
        await oldLogin.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public void AvatarEncoder_ResizesAndPreservesAspectRatio()
    {
        using var bitmap = new SKBitmap(1200, 600);
        bitmap.Erase(SKColors.Green);
        using var png = bitmap.Encode(SKEncodedImageFormat.Png, 100);
        using var input = new MemoryStream(png.ToArray());
        using var avatar = AvatarEncoder.Encode(input);
        using var result = SKCodec.Create(avatar.Content);
        Assert.Equal(SKEncodedImageFormat.Webp, result.EncodedFormat);
        Assert.Equal((512, 256), (result.Info.Width, result.Info.Height));
    }

    [Fact]
    public async Task LoginFailure_LimitsEachIdentifierAndClientAddressSeparately()
    {
        var user = await api.CreateUserAsync();
        await using var scope = api.Services.CreateAsyncScope();
        var dispatcher = scope.ServiceProvider.GetRequiredService<ICommandDispatcher>();
        var request = new LoginRequest { Identifier = user.Email, Password = "WrongPassword123!" };
        var command = new LoginCommand(request, "192.0.2.1");
        for (var attempt = 0; attempt < 5; attempt++)
        {
            await Assert.ThrowsAsync<UnauthorizedException>(() =>
                dispatcher.SendAsync(command, CancellationToken.None));
        }
        await Assert.ThrowsAsync<TooManyRequestsException>(() =>
            dispatcher.SendAsync(command, CancellationToken.None));
        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            dispatcher.SendAsync(command with { ClientIp = "192.0.2.2" }, CancellationToken.None));
    }

    [Fact]
    public async Task UploadAvatar_ThenDestroy_StoresAndRemovesImage()
    {
        var user = await api.CreateUserAsync();
        var client = api.Client(user);

        using var file = TestApi.PngUpload("avatar.PNG");
        var upload = await (await client.PostAsync("/api/auth/me/avatar", file))
            .ShouldHaveStatus(HttpStatusCode.OK);
        var avatarUrl = upload.Str("avatarUrl");
        Assert.True(api.Images.Exists(avatarUrl));
        Assert.Equal(avatarUrl, (await client.GetJsonAsync("/api/auth/me")).Str("avatarUrl"));

        var destroy = await (await client.DeleteAsync("/api/auth/me/avatar")).ShouldHaveStatus(HttpStatusCode.OK);

        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(5));
        while (api.Images.Exists(avatarUrl))
        {
            await Task.Delay(25, timeout.Token);
        }
        Assert.StartsWith("https://ui-avatars.com/api/", destroy.Str("avatarUrl"));
    }

    [Fact]
    public async Task ReplaceAndDestroyAvatar_WithBackgroundJobs_DeletesOnlyRetiredImages()
    {
        var user = await api.CreateUserAsync();
        await using var host = api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("BackgroundJobs:Enabled", "true");
            builder.UseSetting("BackgroundJobs:WorkerCount", "1");
            builder.UseSetting("Database:MigrateOnStartup", "false");
        });
        using var client = host.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", user.Token);
        var jobStorage = host.Services.GetRequiredService<JobStorage>();

        using var firstFile = TestApi.PngUpload();
        var first = await (await client.PostAsync("/api/auth/me/avatar", firstFile)).ShouldHaveStatus(HttpStatusCode.OK);
        var firstUrl = first.Str("avatarUrl");

        using var replacementFile = TestApi.PngUpload();
        var replacement = await (await client.PostAsync("/api/auth/me/avatar", replacementFile)).ShouldHaveStatus(HttpStatusCode.OK);
        var replacementUrl = replacement.Str("avatarUrl");

        Assert.Equal(replacementUrl, (await client.GetJsonAsync("/api/auth/me")).Str("avatarUrl"));
        await WaitForAvatarDeletionAsync(jobStorage, firstUrl);
        Assert.True(api.Images.Exists(replacementUrl));

        var reset = await (await client.DeleteAsync("/api/auth/me/avatar")).ShouldHaveStatus(HttpStatusCode.OK);
        Assert.StartsWith("https://ui-avatars.com/api/", reset.Str("avatarUrl"));
        Assert.Equal(reset.Str("avatarUrl"), (await client.GetJsonAsync("/api/auth/me")).Str("avatarUrl"));
        await WaitForAvatarDeletionAsync(jobStorage, replacementUrl);
    }

    [Fact]
    public async Task DestroyAvatar_ProfileUpdateFails_KeepsCurrentImage()
    {
        var user = await api.CreateUserAsync();
        using var client = api.Client(user);
        using var file = TestApi.PngUpload();
        var upload = await (await client.PostAsync("/api/auth/me/avatar", file)).ShouldHaveStatus(HttpStatusCode.OK);
        var avatarUrl = upload.Str("avatarUrl");

        await using var host = api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("Database:MigrateOnStartup", "false");
            builder.ConfigureTestServices(services =>
                services.AddScoped<IUserValidator<AppUser>, RejectProfileUpdate>());
        });
        using var failingClient = host.CreateClient();
        failingClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", user.Token);

        await (await failingClient.DeleteAsync("/api/auth/me/avatar")).ShouldHaveStatus(HttpStatusCode.BadRequest);

        Assert.Equal(avatarUrl, (await client.GetJsonAsync("/api/auth/me")).Str("avatarUrl"));
        Assert.True(api.Images.Exists(avatarUrl));
    }

    private async Task WaitForAvatarDeletionAsync(JobStorage jobStorage, string url)
    {
        var publicId = Path.GetFileNameWithoutExtension(url);
        var monitoring = jobStorage.GetMonitoringApi();
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(45));
        while (!monitoring.SucceededJobs(0, 20).Any(entry =>
            entry.Value.Job is { } job && job.Type == typeof(OnDeleteAvatarImageJob) && Equals(job.Args[0], publicId)))
        {
            await Task.Delay(TimeSpan.FromMilliseconds(100), timeout.Token);
        }

        Assert.False(api.Images.Exists(url));
    }

    public sealed class RejectProfileUpdate : IUserValidator<AppUser>
    {
        public Task<IdentityResult> ValidateAsync(UserManager<AppUser> manager, AppUser user) =>
            Task.FromResult(IdentityResult.Failed(new IdentityError { Description = "Profile update rejected." }));
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task Register_RoleAssignmentFails_RollsBackNewUser()
    {
        var email = $"reg{Guid.NewGuid():N}@example.test";
        var password = "Pw-register1Aa1!";
        await using var host = api.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IUserStore<AppUser>>();
            services.AddScoped<IUserStore<AppUser>, FailingRoleUserStore>();
        }));
        using var client = host.CreateClient();

        var response = await client.PostAsJsonAsync("/api/auth/register", new
        {
            username = $"reg{Guid.NewGuid():N}"[..20],
            email,
            password,
            confirmPassword = password,
        });

        await response.ShouldHaveStatus(HttpStatusCode.InternalServerError);
        await using var scope = api.Services.CreateAsyncScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
        Assert.Null(await users.FindByEmailAsync(email));
    }

    private sealed class FailingRoleUserStore(ApplicationDbContext context)
        : UserStore<AppUser, IdentityRole<int>, ApplicationDbContext, int>(context)
    {
        public override Task AddToRoleAsync(AppUser user, string normalizedRoleName, CancellationToken cancellationToken = default) =>
            throw new InvalidOperationException("Role assignment failed.");
    }


    [Theory]
    [InlineData("DuplicateEmail")]
    [InlineData("DuplicateUserName")]
    public async Task Register_DuplicateAccountData_ReturnsConflict(string code)
    {
        var user = await api.CreateUserAsync();

        var response = await api.Client().PostAsJsonAsync("/api/auth/register", new
        {
            username = code == "DuplicateUserName" ? user.UserName.ToUpperInvariant() : $"dup{Guid.NewGuid():N}"[..20],
            email = code == "DuplicateEmail" ? user.Email.ToUpperInvariant() : $"dup{Guid.NewGuid():N}@example.test",
            password = user.Password,
            confirmPassword = user.Password,
        });

        var problem = await response.ShouldHaveStatus(HttpStatusCode.Conflict);
        Assert.Equal(code, problem.Str("code"));
    }

    [Theory]
    [InlineData("DuplicateEmail")]
    [InlineData("DuplicateUserName")]
    public async Task Register_ConcurrentDuplicateAccountData_CreatesOnlyOneAccount(string code)
    {
        var userName = $"race{Guid.NewGuid():N}"[..20];
        var email = $"race{Guid.NewGuid():N}@example.test";
        const string password = "Pw-register1Aa1!";
        var client = api.Client();

        var responses = await Task.WhenAll(
            RegisterAsync(userName, email),
            RegisterAsync(
                code == "DuplicateUserName" ? userName.ToUpperInvariant() : $"race{Guid.NewGuid():N}"[..20],
                code == "DuplicateEmail" ? email.ToUpperInvariant() : $"race{Guid.NewGuid():N}@example.test"));

        Assert.Single(responses, response => response.StatusCode == HttpStatusCode.OK);
        var conflict = Assert.Single(responses, response => response.StatusCode != HttpStatusCode.OK);
        Assert.Equal(code, (await conflict.ShouldHaveStatus(HttpStatusCode.Conflict)).Str("code"));

        Task<HttpResponseMessage> RegisterAsync(string username, string address) =>
            client.PostAsJsonAsync("/api/auth/register", new { username, email = address, password, confirmPassword = password });
    }

    [Fact]
    public async Task Register_WeakPassword_ReturnsBadRequest()
    {
        var response = await api.Client().PostAsJsonAsync("/api/auth/register", new
        {
            username = $"weak{Guid.NewGuid():N}"[..20],
            email = $"weak{Guid.NewGuid():N}@example.test",
            password = "alllowercase",
            confirmPassword = "alllowercase",
        });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Theory]
    [InlineData("DuplicateUserName")]
    [InlineData("DuplicateEmail")]
    public async Task UpdateProfile_DuplicateAccountData_ReturnsConflictAndKeepsProfile(string code)
    {
        var other = await api.CreateUserAsync();
        var user = await api.CreateUserAsync();
        var client = api.Client(user);
        var request = code == "DuplicateUserName"
            ? new UpdateProfileRequest { UserName = other.UserName.ToUpperInvariant() }
            : new UpdateProfileRequest { Email = other.Email.ToUpperInvariant() };

        var response = await client.PutAsJsonAsync("/api/auth/me", request);

        Assert.Equal(code, (await response.ShouldHaveStatus(HttpStatusCode.Conflict)).Str("code"));
        var profile = await client.GetJsonAsync("/api/auth/me");
        Assert.Equal(user.UserName, profile.Str("userName"));
        Assert.Equal(user.Email, profile.Str("email"));
    }

    [Fact]
    public async Task ChangePassword_WrongCurrentPassword_ReturnsBadRequest()
    {
        var user = await api.CreateUserAsync();

        var response = await api.Client(user).PostAsJsonAsync("/api/auth/me/change-password", new
        {
            currentPassword = "Wrong-password1!",
            newPassword = "Pw-changed1Aa1!",
            confirmPassword = "Pw-changed1Aa1!",
        });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Login_UnknownEmail_ReturnsUnauthorized()
    {
        var response = await api.Client().PostAsJsonAsync("/api/auth/login", new { email = $"nobody{Guid.NewGuid():N}@example.test", password = "Pw-nobody1Aa1!" });

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Login_WrongPassword_ReturnsUnauthorized()
    {
        var user = await api.CreateUserAsync();

        var response = await api.Client().PostAsJsonAsync("/api/auth/login", new { email = user.Email, password = "Wrong-password1!" });

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Me_WithoutToken_ReturnsUnauthorized()
    {
        var response = await api.Client().GetAsync("/api/auth/me");

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Theory]
    [InlineData("notes.txt")]
    [InlineData("pretending.png")]
    public async Task UploadAvatar_NonImageReturnsBadRequestAndKeepsCurrentAvatar(string fileName)
    {
        var client = api.Client(await api.CreateUserAsync());
        using var currentImage = TestApi.PngUpload();
        var upload = await (await client.PostAsync("/api/auth/me/avatar", currentImage))
            .ShouldHaveStatus(HttpStatusCode.OK);
        var currentAvatar = upload.Str("avatarUrl");

        using var file = new MultipartFormDataContent();
        var content = new StringContent("This is text rather than an image.");
        content.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        file.Add(content, "file", fileName);

        await (await client.PostAsync("/api/auth/me/avatar", file)).ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.Equal(currentAvatar, (await client.GetJsonAsync("/api/auth/me")).Str("avatarUrl"));
        Assert.True(api.Images.Exists(currentAvatar));
    }

    [Theory]
    [InlineData("avatar.jpg")]
    [InlineData("avatar.txt")]
    public async Task UploadAvatar_ImageWithMismatchedExtensionReturnsBadRequest(string fileName)
    {
        var client = api.Client(await api.CreateUserAsync());
        using var file = TestApi.PngUpload(fileName);

        await (await client.PostAsync("/api/auth/me/avatar", file)).ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Login_TooManyFailures_ReturnsTooManyRequestsEvenWithRightPassword()
    {
        var user = await api.CreateUserAsync();

        // The default limit: 5 failed sign-ins per identifier and IP in 15 minutes
        for (var attempt = 0; attempt < 5; attempt++)
        {
            var failed = await api.Client().PostAsJsonAsync("/api/auth/login", new { email = user.Email, password = "Wrong-password1!" });
            await failed.ShouldHaveStatus(HttpStatusCode.Unauthorized);
        }

        var limited = await api.Client().PostAsJsonAsync("/api/auth/login", new { email = user.Email, password = user.Password });

        await limited.ShouldHaveStatus(HttpStatusCode.TooManyRequests);
        Assert.True(limited.Headers.RetryAfter?.Delta > TimeSpan.Zero);
    }

    [Fact]
    public async Task Login_SuccessAfterFailures_ClearsTheFailureCount()
    {
        var user = await api.CreateUserAsync();
        for (var attempt = 0; attempt < 4; attempt++)
        {
            await api.Client().PostAsJsonAsync("/api/auth/login", new { email = user.Email, password = "Wrong-password1!" });
        }

        await api.LoginAsync(user.Email, user.Password);

        for (var attempt = 0; attempt < 4; attempt++)
        {
            var failed = await api.Client().PostAsJsonAsync("/api/auth/login", new { email = user.Email, password = "Wrong-password1!" });
            await failed.ShouldHaveStatus(HttpStatusCode.Unauthorized);
        }
    }

    #endregion

    #region Validation cases

    [Fact]
    public async Task Register_PasswordsDoNotMatch_ReturnsValidationErrors()
    {
        var response = await api.Client().PostAsJsonAsync("/api/auth/register", new
        {
            username = "mismatch",
            email = "mismatch@example.test",
            password = "Pw-abcdefgAa1!",
            confirmPassword = "Pw-different1!",
        });

        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]?["ConfirmPassword"]);
    }

    #endregion
}
