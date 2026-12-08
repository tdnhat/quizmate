using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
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
    public async Task Login_ValidCredentials_ReturnsProfileTokenWithUserRole()
    {
        var user = await api.CreateUserAsync();

        var response = await api.Client().PostAsJsonAsync("/api/auth/login", new { email = user.Email, password = user.Password });

        var body = await response.ShouldHaveStatus(HttpStatusCode.OK);
        Assert.Equal(user.Id, body.Int("id"));
        Assert.Equal("User", body.Str("role"));
        var roles = new JwtSecurityTokenHandler().ReadJwtToken(body.Str("token")).Claims
            .Where(c => c.Type == "role").Select(c => c.Value);
        Assert.Equal(new[] { "User" }, roles);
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
    public async Task UpdateProfile_DisplayName_IsPersisted()
    {
        var user = await api.CreateUserAsync();
        var client = api.Client(user);

        var response = await client.PutAsJsonAsync("/api/auth/update-profile", new { displayName = "Quiz Master" });

        var body = await response.ShouldHaveStatus(HttpStatusCode.OK);
        Assert.Equal("Quiz Master", body.Str("displayName"));
        Assert.Equal("Quiz Master", (await client.GetJsonAsync("/api/auth/me")).Str("displayName"));
    }

    [Fact]
    public async Task ChangePassword_ValidRequest_NewPasswordWorksOldDoesNot()
    {
        var user = await api.CreateUserAsync();
        const string newPassword = "Pw-changed1Aa1!";

        var response = await api.Client(user).PostAsJsonAsync("/api/auth/change-password", new
        {
            currentPassword = user.Password,
            newPassword,
            confirmPassword = newPassword,
        });

        await response.ShouldHaveStatus(HttpStatusCode.OK);
        await api.LoginAsync(user.Email, newPassword);
        var oldLogin = await api.Client().PostAsJsonAsync("/api/auth/login", new { email = user.Email, password = user.Password });
        await oldLogin.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task UploadAvatar_ThenDestroy_StoresAndRemovesImage()
    {
        var user = await api.CreateUserAsync();
        var client = api.Client(user);

        var upload = await (await client.PostAsync("/api/auth/upload-avatar", TestApi.PngUpload()))
            .ShouldHaveStatus(HttpStatusCode.OK);
        var avatarUrl = upload.Str("avatarUrl");
        Assert.True(api.Images.Exists(avatarUrl));
        Assert.Equal(avatarUrl, (await client.GetJsonAsync("/api/auth/me")).Str("avatarUrl"));

        var destroy = await (await client.DeleteAsync("/api/auth/destroy-avatar")).ShouldHaveStatus(HttpStatusCode.OK);

        Assert.False(api.Images.Exists(avatarUrl));
        Assert.StartsWith("https://ui-avatars.com/api/", destroy.Str("avatarUrl"));
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task Register_DuplicateEmail_ReturnsBadRequest()
    {
        var user = await api.CreateUserAsync();

        var response = await api.Client().PostAsJsonAsync("/api/auth/register", new
        {
            username = $"dup{Guid.NewGuid():N}"[..20],
            email = user.Email,
            password = user.Password,
            confirmPassword = user.Password,
        });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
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

    [Fact]
    public async Task UpdateProfile_TakenUserName_ReturnsBadRequest()
    {
        var other = await api.CreateUserAsync();

        var response = await api.Client(await api.CreateUserAsync()).PutAsJsonAsync("/api/auth/update-profile", new { userName = other.UserName });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task ChangePassword_WrongCurrentPassword_ReturnsBadRequest()
    {
        var user = await api.CreateUserAsync();

        var response = await api.Client(user).PostAsJsonAsync("/api/auth/change-password", new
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

    [Fact]
    public async Task UploadAvatar_NotAnImageExtension_IsAccepted_KnownGap()
    {
        // Cloudinary rejects non-images server-side; the API itself does not validate the type.
        // Phase 2+ should validate uploads in the API and flip this to 400.
        var user = await api.CreateUserAsync();
        var file = new MultipartFormDataContent { { new StringContent("not an image"), "file", "notes.txt" } };

        var response = await api.Client(user).PostAsync("/api/auth/upload-avatar", file);

        await response.ShouldHaveStatus(HttpStatusCode.OK);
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
