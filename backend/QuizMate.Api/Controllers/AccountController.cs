using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Api.Extensions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Account.Commands.Auth;
using QuizMate.Application.Account.Commands.Profile;
using QuizMate.Application.Account.Queries.Profile;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;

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
        [HttpPut("update-profile")] // Compatibility route
        [Authorize]
        public Task<UserResponse> UpdateProfile([FromBody] UpdateProfileRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateProfileCommand(request), cancellationToken);

        [HttpPost("me/avatar")]
        [HttpPost("upload-avatar")] // Compatibility route
        [Authorize]
        public async Task<AvatarResponse> UploadAvatar(IFormFile? file, CancellationToken cancellationToken)
        {
            using var upload = file.ToFileUpload();
            return await _commandDispatcher.SendAsync(new UploadAvatarCommand(upload), cancellationToken);
        }

        [HttpDelete("me/avatar")]
        [HttpDelete("destroy-avatar")] // Compatibility route
        [Authorize]
        public Task<AvatarResponse> DestroyAvatar(CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new DestroyAvatarCommand(), cancellationToken);

        [HttpPost("register")]
        public Task<RegisterResponse> Register([FromBody] RegisterRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new RegisterCommand(request), cancellationToken);

        [HttpPost("login")]
        public Task<UserResponse> Login([FromBody] LoginRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new LoginCommand(request), cancellationToken);

        [HttpPost("me/change-password")]
        [HttpPost("change-password")] // Compatibility route
        [Authorize]
        public Task<UserResponse> ChangePassword([FromBody] ChangePasswordRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ChangePasswordCommand(request), cancellationToken);
    }
}
