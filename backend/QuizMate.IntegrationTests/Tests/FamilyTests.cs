using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Enums;
using QuizMate.Infrastructure.Data;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

/// <summary>
/// A parent links to a student either by an invite code the student accepts, or by creating a Managed Child Account
/// (username and password, no email) that the parent can reset and later upgrade to an independent account.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class FamilyTests(QuizMateApiFactory api)
{
    #region Helpers

    private sealed record ManagedChild(ManagedChildResponse Response, string Password)
    {
        public int StudentId => Response.StudentId;
        public string UserName => Response.UserName;
    }

    private Task<TestUser> CreateParentAsync() => api.CreateUserAsync("parent", PersonaType.Parent);

    private static string NewChildUserName() => $"kid{Guid.NewGuid():N}"[..16];

    private static string NewPassword() => $"Pw-{Guid.NewGuid():N}"[..13] + "Aa1!";

    private async Task<ManagedChild> CreateChildAsync(TestUser parent)
    {
        var password = NewPassword();
        var response = await (await api.Client(parent).PostAsJsonAsync("/api/family/children", new
        {
            username = NewChildUserName(),
            displayName = "Little One",
            password,
        })).ShouldHaveStatus<ManagedChildResponse>(HttpStatusCode.Created);
        return new ManagedChild(response, password);
    }

    private async Task<FamilyInviteResponse> CreateInviteAsync(TestUser parent) =>
        await (await api.Client(parent).PostAsync("/api/family/invite-codes", null))
            .ShouldHaveStatus<FamilyInviteResponse>(HttpStatusCode.OK);

    private Task<HttpResponseMessage> AcceptAsync(TestUser student, string inviteCode) =>
        api.Client(student).PostAsJsonAsync("/api/family/links/accept", new { inviteCode });

    private async Task<ParentStudentLinkResponse> LinkByInviteAsync(TestUser parent, TestUser student)
    {
        var invite = await CreateInviteAsync(parent);
        return await (await AcceptAsync(student, invite.InviteCode))
            .ShouldHaveStatus<ParentStudentLinkResponse>(HttpStatusCode.OK);
    }

    private Task<List<LinkedChildResponse>> GetChildrenAsync(TestUser parent) =>
        api.Client(parent).GetAsync<List<LinkedChildResponse>>("/api/family/children");

    private Task<List<LinkedParentResponse>> GetParentsAsync(TestUser student) =>
        api.Client(student).GetAsync<List<LinkedParentResponse>>("/api/family/parents");

    private Task<HttpResponseMessage> ResetPasswordAsync(TestUser parent, int studentId, string newPassword) =>
        api.Client(parent).PostAsJsonAsync($"/api/family/children/{studentId}/reset-password", new { newPassword });

    private Task<HttpResponseMessage> UpgradeAsync(TestUser parent, int studentId, string email) =>
        api.Client(parent).PostAsJsonAsync($"/api/family/children/{studentId}/upgrade", new { email });

    private Task<HttpResponseMessage> CompleteUpgradeRequestAsync(string token, string newPassword) =>
        api.Client().PostAsJsonAsync("/api/auth/complete-managed-upgrade", new { token, newPassword });

    private async Task<string> CompleteUpgradeAsync(TestUser parent, int studentId, string email, string? newPassword = null)
    {
        await (await UpgradeAsync(parent, studentId, email)).ShouldHaveStatus(HttpStatusCode.NoContent);
        var token = api.Emails.ExtractTokenFor(email);
        var password = newPassword ?? NewPassword();
        await (await CompleteUpgradeRequestAsync(token, password)).ShouldHaveStatus(HttpStatusCode.NoContent);
        return password;
    }

    private Task<HttpResponseMessage> RevokeAsync(TestUser? actor, int linkId) =>
        api.Client(actor).DeleteAsync($"/api/family/links/{linkId}");

    #endregion

    #region Happy cases

    [Fact]
    public async Task CreateManagedChild_ValidRequest_ReturnsCreatedChildWithoutEmail()
    {
        var parent = await CreateParentAsync();
        var userName = NewChildUserName();
        var password = NewPassword();

        var response = await api.Client(parent).PostAsJsonAsync("/api/family/children", new
        {
            username = $"  {userName}  ",
            displayName = "  Little One  ",
            password,
            educationStage = EducationStage.LowerSecondary,
            curriculumId = TestApi.SeededCurriculumId,
            gradeId = TestApi.SeededGradeId,
            learningGoal = "Learn fractions",
        });

        var child = await response.ShouldHaveStatus<ManagedChildResponse>(HttpStatusCode.Created);
        Assert.Equal(userName, child.UserName);
        Assert.Equal("Little One", child.DisplayName);
        Assert.True(child.StudentId > 0);
        Assert.True(child.LinkId > 0);

        // The child signs in with the username (identifier), not an email.
        var login = await api.Client().PostAsJsonAsync("/api/auth/login", new { identifier = userName, password });
        var me = await login.ShouldHaveStatus<UserResponse>(HttpStatusCode.OK);
        Assert.Equal(child.StudentId, me.Id);
        Assert.True(me.IsManagedChild);
        Assert.Null(me.Email);
        Assert.Equal("Student", me.Role);
        Assert.Equal("Student", me.DefaultPersona);
        Assert.Equal("LowerSecondary", me.StudentProfile?.EducationStage);
        Assert.Equal(TestApi.SeededGradeId, me.StudentProfile?.GradeId);
    }

    [Fact]
    public async Task GetChildren_AfterCreatingManagedChild_ListsChildWithProfile()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);

        var children = await GetChildrenAsync(parent);

        var listed = Assert.Single(children);
        Assert.Equal(child.Response.LinkId, listed.LinkId);
        Assert.Equal(child.StudentId, listed.StudentId);
        Assert.Equal(child.UserName, listed.UserName);
        Assert.Equal("Little One", listed.DisplayName);
        Assert.True(listed.IsManagedChild);
        Assert.Equal("ManagedChild", listed.LinkType);
        Assert.NotNull(listed.LinkedAt);
        Assert.NotNull(listed.StudentProfile);
    }

    [Fact]
    public async Task GetParents_ManagedChild_ListsCreatingParent()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);
        var childUser = await api.LoginAsync(child.UserName, child.Password);

        var parents = await GetParentsAsync(childUser);

        var listed = Assert.Single(parents);
        Assert.Equal(parent.Id, listed.ParentId);
        Assert.Equal(parent.UserName, listed.UserName);
        Assert.Equal(child.Response.LinkId, listed.LinkId);
        Assert.Equal("ManagedChild", listed.LinkType);
    }

    [Fact]
    public async Task GetChildren_OnlyActiveLinksOfCaller_ExcludesPendingInvitesAndOtherParents()
    {
        var parent = await CreateParentAsync();
        var otherParent = await CreateParentAsync();
        await CreateInviteAsync(parent);
        await CreateChildAsync(otherParent);
        var child = await CreateChildAsync(parent);

        var children = await GetChildrenAsync(parent);

        Assert.Equal(child.StudentId, Assert.Single(children).StudentId);
    }

    [Fact]
    public async Task ResetManagedChildPassword_ValidRequest_ChildSignsInWithNewPasswordOnly()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);
        var oldSession = await api.LoginAsync(child.UserName, child.Password);
        var newPassword = NewPassword();

        var response = await ResetPasswordAsync(parent, child.StudentId, newPassword);

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        var login = await api.Client().PostAsJsonAsync("/api/auth/login", new { identifier = child.UserName, password = newPassword });
        Assert.Equal(child.StudentId, (await login.ShouldHaveStatus<UserResponse>(HttpStatusCode.OK)).Id);
        var oldLogin = await api.Client().PostAsJsonAsync("/api/auth/login", new { identifier = child.UserName, password = child.Password });
        await oldLogin.ShouldHaveStatus(HttpStatusCode.Unauthorized);
        // The reset rotates the security stamp, so the child's earlier token stops working.
        await api.Client(oldSession).GetJsonAsync("/api/auth/me", HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task UpgradeManagedChild_ValidEmail_SendsConfirmationAndCompletesOnlyAfterChildSetsNewPassword()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);
        var oldSession = await api.LoginAsync(child.UserName, child.Password);
        var email = $"{child.UserName}@example.test";

        var response = await UpgradeAsync(parent, child.StudentId, email);
        await response.ShouldHaveStatus(HttpStatusCode.NoContent);

        // Before confirmation: child is still managed and the email is not yet claimed.
        Assert.True(Assert.Single(await GetChildrenAsync(parent)).IsManagedChild);
        using (var scope = api.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var outbound = await db.OutboundEmails
                .Where(item => item.Recipient == email)
                .OrderByDescending(item => item.Id)
                .FirstOrDefaultAsync();
            Assert.NotNull(outbound);
            Assert.Equal(OutboundEmailStatus.Sent, outbound.Status);
        }

        var message = api.Emails.LatestFor(email);
        Assert.True(message.PlainTextBody.Contains("/account/complete-upgrade#token=", StringComparison.Ordinal));
        Assert.False(message.HtmlBody.Contains("?token=", StringComparison.Ordinal));
        var token = api.Emails.ExtractTokenFor(email);
        var newPassword = NewPassword();
        await (await CompleteUpgradeRequestAsync(token, newPassword)).ShouldHaveStatus(HttpStatusCode.NoContent);

        // Parent's original password no longer works; old sessions are invalidated.
        await (await api.Client().PostAsJsonAsync("/api/auth/login", new { identifier = email, password = child.Password }))
            .ShouldHaveStatus(HttpStatusCode.Unauthorized);
        await api.Client(oldSession).GetJsonAsync("/api/auth/me", HttpStatusCode.Unauthorized);

        var childUser = await api.LoginAsync(email, newPassword);
        var me = await api.Client(childUser).GetAsync<UserResponse>("/api/auth/me");
        Assert.Equal(child.StudentId, me.Id);
        Assert.False(me.IsManagedChild);
        Assert.Equal(email, me.Email);
        var listed = Assert.Single(await GetChildrenAsync(parent));
        Assert.False(listed.IsManagedChild);
    }

    [Fact]
    public async Task UpgradeManagedChild_ResendWithNewEmail_RevokesPreviousToken()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);
        var firstEmail = $"{child.UserName}.first@example.test";
        var secondEmail = $"{child.UserName}.second@example.test";

        await (await UpgradeAsync(parent, child.StudentId, firstEmail)).ShouldHaveStatus(HttpStatusCode.NoContent);
        var firstToken = api.Emails.ExtractTokenFor(firstEmail);

        await (await UpgradeAsync(parent, child.StudentId, secondEmail)).ShouldHaveStatus(HttpStatusCode.NoContent);
        var secondToken = api.Emails.ExtractTokenFor(secondEmail);

        await (await CompleteUpgradeRequestAsync(firstToken, NewPassword())).ShouldHaveStatus(HttpStatusCode.BadRequest);
        await (await CompleteUpgradeRequestAsync(secondToken, NewPassword())).ShouldHaveStatus(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task CompleteManagedUpgrade_InvalidOrReusedToken_ReturnsBadRequest()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);
        var email = $"{child.UserName}@example.test";

        await (await CompleteUpgradeRequestAsync("non-existent-token", NewPassword())).ShouldHaveStatus(HttpStatusCode.BadRequest);

        await (await UpgradeAsync(parent, child.StudentId, email)).ShouldHaveStatus(HttpStatusCode.NoContent);
        var token = api.Emails.ExtractTokenFor(email);
        await (await CompleteUpgradeRequestAsync(token, NewPassword())).ShouldHaveStatus(HttpStatusCode.NoContent);

        await (await CompleteUpgradeRequestAsync(token, NewPassword())).ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task CreateInviteCode_Parent_ReturnsPendingCodeValidFor24Hours()
    {
        var parent = await CreateParentAsync();
        var before = DateTime.UtcNow;

        var invite = await CreateInviteAsync(parent);

        Assert.True(invite.LinkId > 0);
        Assert.Equal(8, invite.InviteCode.Length);
        Assert.Equal(invite.InviteCode.ToUpperInvariant(), invite.InviteCode);
        Assert.InRange(invite.ExpiresAt.ToUniversalTime(), before.AddHours(24).AddMinutes(-1), DateTime.UtcNow.AddHours(24).AddMinutes(1));
    }

    [Fact]
    public async Task AcceptInvite_Student_LinksBothWays()
    {
        var parent = await CreateParentAsync();
        var student = await api.CreateUserAsync("student");
        var invite = await CreateInviteAsync(parent);

        // Codes are matched case-insensitively.
        var response = await AcceptAsync(student, invite.InviteCode.ToLowerInvariant());

        var link = await response.ShouldHaveStatus<ParentStudentLinkResponse>(HttpStatusCode.OK);
        Assert.Equal(invite.LinkId, link.LinkId);
        Assert.Equal(parent.Id, link.ParentId);
        Assert.Equal(student.Id, link.StudentId);
        Assert.Equal("Invited", link.LinkType);
        Assert.Equal("Active", link.Status);
        Assert.NotNull(link.LinkedAt);

        var child = Assert.Single(await GetChildrenAsync(parent));
        Assert.Equal(student.Id, child.StudentId);
        Assert.False(child.IsManagedChild);
        Assert.Equal("Invited", child.LinkType);
        var listedParent = Assert.Single(await GetParentsAsync(student));
        Assert.Equal(parent.Id, listedParent.ParentId);
        Assert.Equal(link.LinkId, listedParent.LinkId);
    }

    [Fact]
    public async Task AcceptInvite_TwoParents_StudentListsBoth()
    {
        var mother = await CreateParentAsync();
        var father = await CreateParentAsync();
        var student = await api.CreateUserAsync("student");

        await LinkByInviteAsync(mother, student);
        await LinkByInviteAsync(father, student);

        var parents = await GetParentsAsync(student);
        Assert.Equal(new[] { mother.Id, father.Id }.Order(), parents.Select(p => p.ParentId).Order());
    }

    [Fact]
    public async Task RevokeLink_ParentRevokesInvitedLink_RemovesLinkForBoth()
    {
        var parent = await CreateParentAsync();
        var student = await api.CreateUserAsync("student");
        var link = await LinkByInviteAsync(parent, student);

        var response = await RevokeAsync(parent, link.LinkId);

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        Assert.Empty(await GetChildrenAsync(parent));
        Assert.Empty(await GetParentsAsync(student));
    }

    [Fact]
    public async Task RevokeLink_StudentRevokesInvitedLink_ReturnsNoContent()
    {
        var parent = await CreateParentAsync();
        var student = await api.CreateUserAsync("student");
        var link = await LinkByInviteAsync(parent, student);

        var response = await RevokeAsync(student, link.LinkId);

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        Assert.Empty(await GetParentsAsync(student));
        Assert.Empty(await GetChildrenAsync(parent));
    }

    [Fact]
    public async Task RevokeLink_ParentRevokesManagedChildLink_ReturnsConflictUntilUpgraded()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);

        var blocked = await RevokeAsync(parent, child.Response.LinkId);

        await blocked.ShouldHaveStatus(HttpStatusCode.Conflict);
        Assert.Single(await GetChildrenAsync(parent));

        await CompleteUpgradeAsync(parent, child.StudentId, $"{child.UserName}@example.test");

        var response = await RevokeAsync(parent, child.Response.LinkId);

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        Assert.Empty(await GetChildrenAsync(parent));
    }

    [Fact]
    public async Task RevokeLink_UpgradedChildRevokesOwnLink_ChildNoLongerListed()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);
        var email = $"{child.UserName}@example.test";
        var newPassword = await CompleteUpgradeAsync(parent, child.StudentId, email);
        var childUser = await api.LoginAsync(email, newPassword);

        var response = await RevokeAsync(childUser, child.Response.LinkId);

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        Assert.Empty(await GetChildrenAsync(parent));
    }

    [Fact]
    public async Task RevokeLink_AlreadyRevoked_ReturnsNoContent()
    {
        var parent = await CreateParentAsync();
        var student = await api.CreateUserAsync("student");
        var link = await LinkByInviteAsync(parent, student);
        await (await RevokeAsync(parent, link.LinkId)).ShouldHaveStatus(HttpStatusCode.NoContent);

        var response = await RevokeAsync(parent, link.LinkId);

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task RevokeLink_Admin_RevokesAnyLink()
    {
        var parent = await CreateParentAsync();
        var student = await api.CreateUserAsync("student");
        var link = await LinkByInviteAsync(parent, student);
        var admin = await api.CreateAdminAsync();

        var response = await RevokeAsync(admin, link.LinkId);

        await response.ShouldHaveStatus(HttpStatusCode.NoContent);
        Assert.Empty(await GetParentsAsync(student));
    }

    [Fact]
    public async Task RevokeLink_PendingInvite_CodeCanNoLongerBeAccepted()
    {
        var parent = await CreateParentAsync();
        var student = await api.CreateUserAsync("student");
        var invite = await CreateInviteAsync(parent);

        await (await RevokeAsync(parent, invite.LinkId)).ShouldHaveStatus(HttpStatusCode.NoContent);

        await (await AcceptAsync(student, invite.InviteCode)).ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task AcceptInvite_AfterRevokedLink_RelinksSameParent()
    {
        var parent = await CreateParentAsync();
        var student = await api.CreateUserAsync("student");
        var first = await LinkByInviteAsync(parent, student);
        await (await RevokeAsync(student, first.LinkId)).ShouldHaveStatus(HttpStatusCode.NoContent);

        var second = await LinkByInviteAsync(parent, student);

        Assert.NotEqual(first.LinkId, second.LinkId);
        Assert.Equal(second.LinkId, Assert.Single(await GetParentsAsync(student)).LinkId);
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task AcceptInvite_TooManyAttempts_ReturnsTooManyRequests()
    {
        var student = await api.CreateUserAsync("student");

        // The default limit: 20 codes per user every 15 minutes, counted whether or not the code exists
        for (var attempt = 0; attempt < 20; attempt++)
        {
            await (await AcceptAsync(student, $"NOPE{attempt:0000}")).ShouldHaveStatus(HttpStatusCode.NotFound);
        }

        var invite = await CreateInviteAsync(await CreateParentAsync());
        var limited = await AcceptAsync(student, invite.InviteCode);

        await limited.ShouldHaveStatus(HttpStatusCode.TooManyRequests);
        Assert.True(limited.Headers.RetryAfter?.Delta > TimeSpan.Zero);
    }

    [Fact]
    public async Task UpgradeManagedChild_TooManyEmails_ReturnsTooManyRequests()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);

        // The default limit: 5 upgrade emails per parent an hour
        for (var attempt = 0; attempt < 5; attempt++)
        {
            await (await UpgradeAsync(parent, child.StudentId, $"{Guid.NewGuid():N}@example.com"))
                .ShouldHaveStatus(HttpStatusCode.NoContent);
        }

        var limited = await UpgradeAsync(parent, child.StudentId, $"{Guid.NewGuid():N}@example.com");

        await limited.ShouldHaveStatus(HttpStatusCode.TooManyRequests);
    }

    [Fact]
    public async Task CreateManagedChild_StudentCaller_ReturnsForbidden()
    {
        var student = await api.CreateUserAsync("student");

        var response = await api.Client(student).PostAsJsonAsync("/api/family/children", new
        {
            username = NewChildUserName(),
            displayName = "Kid",
            password = NewPassword(),
        });

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task CreateManagedChild_WithoutToken_ReturnsUnauthorized()
    {
        var response = await api.Client().PostAsJsonAsync("/api/family/children", new
        {
            username = NewChildUserName(),
            displayName = "Kid",
            password = NewPassword(),
        });

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task CreateManagedChild_DuplicateUserName_ReturnsConflict()
    {
        var parent = await CreateParentAsync();
        var existing = await api.CreateUserAsync("taken");

        var response = await api.Client(parent).PostAsJsonAsync("/api/family/children", new
        {
            username = existing.UserName.ToUpperInvariant(),
            displayName = "Kid",
            password = NewPassword(),
        });

        Assert.Equal("DuplicateUserName", (await response.ShouldHaveStatus(HttpStatusCode.Conflict)).Str("code"));
        Assert.Empty(await GetChildrenAsync(parent));
    }

    [Fact]
    public async Task CreateManagedChild_WeakPassword_ReturnsBadRequestAndCreatesNothing()
    {
        var parent = await CreateParentAsync();
        var userName = NewChildUserName();

        var response = await api.Client(parent).PostAsJsonAsync("/api/family/children", new
        {
            username = userName,
            displayName = "Kid",
            password = "alllowercase",
        });

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.Empty(await GetChildrenAsync(parent));
        var login = await api.Client().PostAsJsonAsync("/api/auth/login", new { identifier = userName, password = "alllowercase" });
        await login.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task CreateManagedChild_UnknownCurriculum_ReturnsNotFound()
    {
        var parent = await CreateParentAsync();

        var response = await api.Client(parent).PostAsJsonAsync("/api/family/children", new
        {
            username = NewChildUserName(),
            displayName = "Kid",
            password = NewPassword(),
            curriculumId = int.MaxValue,
        });

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
        Assert.Empty(await GetChildrenAsync(parent));
    }

    [Fact]
    public async Task CreateManagedChild_UnknownGrade_ReturnsNotFound()
    {
        var parent = await CreateParentAsync();

        var response = await api.Client(parent).PostAsJsonAsync("/api/family/children", new
        {
            username = NewChildUserName(),
            displayName = "Kid",
            password = NewPassword(),
            gradeId = int.MaxValue,
        });

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GetChildren_StudentCaller_ReturnsForbidden()
    {
        var student = await api.CreateUserAsync("student");

        await api.Client(student).GetJsonAsync("/api/family/children", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetParents_ParentOnlyCaller_ReturnsForbidden()
    {
        var parent = await CreateParentAsync();

        await api.Client(parent).GetJsonAsync("/api/family/parents", HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetChildren_WithoutToken_ReturnsUnauthorized()
    {
        await api.Client().GetJsonAsync("/api/family/children", HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task ResetManagedChildPassword_AnotherParentsChild_ReturnsNotFound()
    {
        var parent = await CreateParentAsync();
        var otherParent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);

        var response = await ResetPasswordAsync(otherParent, child.StudentId, NewPassword());

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
        await api.LoginAsync(child.UserName, child.Password);
    }

    [Fact]
    public async Task ResetManagedChildPassword_InvitedStudent_ReturnsNotFound()
    {
        var parent = await CreateParentAsync();
        var student = await api.CreateUserAsync("student");
        await LinkByInviteAsync(parent, student);

        var response = await ResetPasswordAsync(parent, student.Id, NewPassword());

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
        await api.LoginAsync(student.Email, student.Password);
    }

    [Fact]
    public async Task ResetManagedChildPassword_RevokedLink_ReturnsNotFound()
    {
        var admin = await api.CreateAdminAsync();
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);
        await (await RevokeAsync(admin, child.Response.LinkId)).ShouldHaveStatus(HttpStatusCode.NoContent);

        var response = await ResetPasswordAsync(parent, child.StudentId, NewPassword());

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Theory]
    [InlineData(PersonaType.Teacher)]
    [InlineData(PersonaType.Parent)]
    public async Task ActivatePersona_ManagedChildActivatingTeacherOrParent_ReturnsForbidden(PersonaType persona)
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);
        var childUser = await api.LoginAsync(child.UserName, child.Password);

        var response = await api.Client(childUser).PostAsJsonAsync("/api/auth/me/personas", new { persona });

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task ResetManagedChildPassword_UnknownStudent_ReturnsNotFound()
    {
        var parent = await CreateParentAsync();

        var response = await ResetPasswordAsync(parent, int.MaxValue, NewPassword());

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ResetManagedChildPassword_UpgradedChild_ReturnsNotFound()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);
        var email = $"{child.UserName}@example.test";
        var newPassword = await CompleteUpgradeAsync(parent, child.StudentId, email);

        var response = await ResetPasswordAsync(parent, child.StudentId, NewPassword());

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
        await api.LoginAsync(email, newPassword);
    }

    [Fact]
    public async Task ResetManagedChildPassword_StudentCaller_ReturnsForbidden()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);
        var childUser = await api.LoginAsync(child.UserName, child.Password);

        var response = await ResetPasswordAsync(childUser, child.StudentId, NewPassword());

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task ResetManagedChildPassword_WeakPassword_ReturnsBadRequestAndKeepsOldPassword()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);

        var response = await ResetPasswordAsync(parent, child.StudentId, "alllowercase");

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        await api.LoginAsync(child.UserName, child.Password);
    }

    [Fact]
    public async Task UpgradeManagedChild_AlreadyUpgraded_ReturnsNotFound()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);
        await CompleteUpgradeAsync(parent, child.StudentId, $"{child.UserName}@example.test");

        var response = await UpgradeAsync(parent, child.StudentId, $"{child.UserName}.again@example.test");

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task UpgradeManagedChild_EmailTaken_ReturnsConflictAndStaysManaged()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);
        var other = await api.CreateUserAsync("taken");

        var response = await UpgradeAsync(parent, child.StudentId, other.Email.ToUpperInvariant());

        Assert.Equal("DuplicateEmail", (await response.ShouldHaveStatus(HttpStatusCode.Conflict)).Str("code"));
        Assert.True(Assert.Single(await GetChildrenAsync(parent)).IsManagedChild);
    }

    [Fact]
    public async Task UpgradeManagedChild_AnotherParentsChild_ReturnsNotFound()
    {
        var parent = await CreateParentAsync();
        var otherParent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);

        var response = await UpgradeAsync(otherParent, child.StudentId, $"{child.UserName}@example.test");

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
        Assert.True(Assert.Single(await GetChildrenAsync(parent)).IsManagedChild);
    }

    [Fact]
    public async Task UpgradeManagedChild_InvitedStudent_ReturnsNotFound()
    {
        var parent = await CreateParentAsync();
        var student = await api.CreateUserAsync("student");
        await LinkByInviteAsync(parent, student);

        var response = await UpgradeAsync(parent, student.Id, $"new{Guid.NewGuid():N}@example.test");

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task UpgradeManagedChild_StudentCaller_ReturnsForbidden()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);
        var childUser = await api.LoginAsync(child.UserName, child.Password);

        var response = await UpgradeAsync(childUser, child.StudentId, $"{child.UserName}@example.test");

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task CreateInviteCode_StudentCaller_ReturnsForbidden()
    {
        var student = await api.CreateUserAsync("student");

        var response = await api.Client(student).PostAsync("/api/family/invite-codes", null);

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task CreateInviteCode_WithoutToken_ReturnsUnauthorized()
    {
        var response = await api.Client().PostAsync("/api/family/invite-codes", null);

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task AcceptInvite_UnknownCode_ReturnsNotFound()
    {
        var student = await api.CreateUserAsync("student");

        var response = await AcceptAsync(student, "ZZZZ9999");

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task AcceptInvite_CodeAlreadyUsed_ReturnsNotFound()
    {
        var parent = await CreateParentAsync();
        var invite = await CreateInviteAsync(parent);
        await (await AcceptAsync(await api.CreateUserAsync("student"), invite.InviteCode)).ShouldHaveStatus(HttpStatusCode.OK);

        var response = await AcceptAsync(await api.CreateUserAsync("student"), invite.InviteCode);

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task AcceptInvite_AlreadyLinkedToParent_ReturnsConflict()
    {
        var parent = await CreateParentAsync();
        var student = await api.CreateUserAsync("student");
        await LinkByInviteAsync(parent, student);
        var second = await CreateInviteAsync(parent);

        var response = await AcceptAsync(student, second.InviteCode);

        await response.ShouldHaveStatus(HttpStatusCode.Conflict);
        Assert.Single(await GetParentsAsync(student));
    }

    [Fact]
    public async Task AcceptInvite_ExpiredCode_ReturnsBadRequest()
    {
        var parent = await CreateParentAsync();
        var student = await api.CreateUserAsync("student");
        var invite = await CreateInviteAsync(parent);
        await using (var scope = api.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            await db.ParentStudentLinks
                .Where(link => link.Id == invite.LinkId)
                .ExecuteUpdateAsync(setters => setters.SetProperty(link => link.InviteExpiresAt, (DateTime?)DateTime.UtcNow.AddMinutes(-1)));
        }

        var response = await AcceptAsync(student, invite.InviteCode);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.Empty(await GetParentsAsync(student));
    }

    [Fact]
    public async Task AcceptInvite_OwnInvite_ReturnsBadRequest()
    {
        var parentAndStudent = await api.CreateUserAsync("both", PersonaType.Parent, PersonaType.Student);
        var invite = await CreateInviteAsync(parentAndStudent);

        var response = await AcceptAsync(parentAndStudent, invite.InviteCode);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task AcceptInvite_ParentOnlyCaller_ReturnsForbidden()
    {
        var parent = await CreateParentAsync();
        var invite = await CreateInviteAsync(parent);

        var response = await AcceptAsync(await CreateParentAsync(), invite.InviteCode);

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task RevokeLink_AnotherParent_ReturnsForbidden()
    {
        var parent = await CreateParentAsync();
        var student = await api.CreateUserAsync("student");
        var link = await LinkByInviteAsync(parent, student);

        var response = await RevokeAsync(await CreateParentAsync(), link.LinkId);

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.Single(await GetParentsAsync(student));
    }

    [Fact]
    public async Task RevokeLink_AnotherParentsPendingInvite_ReturnsForbidden()
    {
        var parent = await CreateParentAsync();
        var invite = await CreateInviteAsync(parent);

        var response = await RevokeAsync(await CreateParentAsync(), invite.LinkId);

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        await (await AcceptAsync(await api.CreateUserAsync("student"), invite.InviteCode)).ShouldHaveStatus(HttpStatusCode.OK);
    }

    [Fact]
    public async Task RevokeLink_UnlinkedStudent_ReturnsForbidden()
    {
        var parent = await CreateParentAsync();
        var student = await api.CreateUserAsync("student");
        var link = await LinkByInviteAsync(parent, student);

        var response = await RevokeAsync(await api.CreateUserAsync("student"), link.LinkId);

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.Single(await GetParentsAsync(student));
    }

    [Fact]
    public async Task RevokeLink_ManagedChildUnlinksItself_ReturnsForbidden()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);
        var childUser = await api.LoginAsync(child.UserName, child.Password);

        var response = await RevokeAsync(childUser, child.Response.LinkId);

        await response.ShouldHaveStatus(HttpStatusCode.Forbidden);
        Assert.Single(await GetChildrenAsync(parent));
    }

    [Fact]
    public async Task RevokeLink_UnknownLink_ReturnsNotFound()
    {
        var parent = await CreateParentAsync();

        var response = await RevokeAsync(parent, int.MaxValue);

        await response.ShouldHaveStatus(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task RevokeLink_WithoutToken_ReturnsUnauthorized()
    {
        var parent = await CreateParentAsync();
        var invite = await CreateInviteAsync(parent);

        var response = await RevokeAsync(null, invite.LinkId);

        await response.ShouldHaveStatus(HttpStatusCode.Unauthorized);
    }

    #endregion

    #region Validation

    [Fact]
    public async Task CreateManagedChild_ShortUserName_ReturnsValidationErrors()
    {
        var parent = await CreateParentAsync();

        var response = await api.Client(parent).PostAsJsonAsync("/api/family/children", new
        {
            username = "ab",
            displayName = "Kid",
            password = NewPassword(),
        });

        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]?["Username"]);
    }

    [Fact]
    public async Task CreateManagedChild_ShortPassword_ReturnsValidationErrors()
    {
        var parent = await CreateParentAsync();

        var response = await api.Client(parent).PostAsJsonAsync("/api/family/children", new
        {
            username = NewChildUserName(),
            displayName = "Kid",
            password = "Aa1!",
        });

        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]?["Password"]);
    }

    [Fact]
    public async Task CreateManagedChild_MissingDisplayName_ReturnsValidationErrors()
    {
        var parent = await CreateParentAsync();

        var response = await api.Client(parent).PostAsJsonAsync("/api/family/children", new
        {
            username = NewChildUserName(),
            password = NewPassword(),
        });

        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]?["DisplayName"]);
    }

    [Fact]
    public async Task CreateManagedChild_ZeroGradeId_ReturnsValidationErrors()
    {
        var parent = await CreateParentAsync();

        var response = await api.Client(parent).PostAsJsonAsync("/api/family/children", new
        {
            username = NewChildUserName(),
            displayName = "Kid",
            password = NewPassword(),
            gradeId = 0,
        });

        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]?["GradeId"]);
    }

    [Fact]
    public async Task ResetManagedChildPassword_ShortPassword_ReturnsValidationErrors()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);

        var response = await ResetPasswordAsync(parent, child.StudentId, "Aa1!");

        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]?["NewPassword"]);
    }

    [Fact]
    public async Task UpgradeManagedChild_InvalidEmail_ReturnsValidationErrors()
    {
        var parent = await CreateParentAsync();
        var child = await CreateChildAsync(parent);

        var response = await UpgradeAsync(parent, child.StudentId, "not-an-email");

        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]?["Email"]);
        Assert.True(Assert.Single(await GetChildrenAsync(parent)).IsManagedChild);
    }

    [Fact]
    public async Task AcceptInvite_CodeTooShort_ReturnsValidationErrors()
    {
        var student = await api.CreateUserAsync("student");

        var response = await AcceptAsync(student, "abc");

        var body = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.NotNull(body["errors"]?["InviteCode"]);
    }

    #endregion
}
