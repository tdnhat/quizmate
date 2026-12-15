using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Api.Extensions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Account.Commands.Auth;
using QuizMate.Application.Account.Commands.Family;
using QuizMate.Application.Account.Commands.Profile;
using QuizMate.Application.Account.Queries.Profile;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Constants;

namespace QuizMate.Api.Controllers
{
    [Route("api/auth")]
    [ApiController]
    public sealed class AccountController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public AccountController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpGet("me")]
        [Authorize]
        public Task<UserResponse> GetMe(CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetCurrentUserQuery(), cancellationToken);

        [HttpPut("me")]
        [Authorize]
        public Task<int> UpdateProfile([FromBody] UpdateProfileRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateProfileCommand(request), cancellationToken);

        [HttpPost("me/avatar")]
        [RequestSizeLimit(UploadLimits.ImageRequestBytes)]
        [Authorize]
        public async Task<AvatarResponse> UploadAvatar(IFormFile? file, CancellationToken cancellationToken)
        {
            using var upload = file.ToFileUpload();
            return await _commandDispatcher.SendAsync(new UploadAvatarCommand(upload), cancellationToken);
        }

        [HttpDelete("me/avatar")]
        [Authorize]
        public Task<AvatarResponse> DestroyAvatar(CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new DestroyAvatarCommand(), cancellationToken);

        [AllowAnonymous]
        [HttpPost("register")]
        public Task<RegisterResponse> Register([FromBody] RegisterRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new RegisterCommand(request), cancellationToken);

        [AllowAnonymous]
        [HttpPost("login")]
        public Task<UserResponse> Login([FromBody] LoginRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new LoginCommand(request, HttpContext.Connection.RemoteIpAddress?.MapToIPv6().ToString()), cancellationToken);

        [AllowAnonymous]
        [HttpPost("complete-managed-upgrade")]
        public async Task<IActionResult> CompleteManagedUpgrade([FromBody] CompleteManagedChildUpgradeRequest request, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new CompleteManagedChildUpgradeCommand(request), cancellationToken);
            return NoContent();
        }

        [HttpPost("me/change-password")]
        [Authorize]
        public Task<UserResponse> ChangePassword([FromBody] ChangePasswordRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ChangePasswordCommand(request), cancellationToken);

        [HttpPost("me/personas")]
        [Authorize]
        public Task<UserResponse> ActivatePersona([FromBody] ActivatePersonaRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ActivatePersonaCommand(request), cancellationToken);

        [HttpPatch("me/default-persona")]
        [Authorize]
        public async Task<IActionResult> SetDefaultPersona([FromBody] SetDefaultPersonaRequest request, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new SetDefaultPersonaCommand(request), cancellationToken);
            return NoContent();
        }

        [HttpPut("me/student-profile")]
        [Authorize(Roles = $"{RoleNames.Student},{RoleNames.Admin}")]
        public async Task<IActionResult> UpdateStudentProfile([FromBody] UpdateStudentProfileRequest request, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new UpdateStudentProfileCommand(request), cancellationToken);
            return NoContent();
        }

        [HttpPut("me/teacher-profile")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public async Task<IActionResult> UpdateTeacherProfile([FromBody] UpdateTeacherProfileRequest request, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new UpdateTeacherProfileCommand(request), cancellationToken);
            return NoContent();
        }
    }
}
