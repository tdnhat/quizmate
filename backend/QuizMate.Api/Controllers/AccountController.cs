using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Api.Extensions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Account;
using QuizMate.Contracts.Account;
using QuizMate.Contracts.Account.Register;

namespace QuizMate.Api.Controllers
{
    [Route("api/auth")]
    [ApiController]
    public class AccountController : ControllerBase
    {
        private readonly ICommandDispatcher _commands;
        private readonly IQueryDispatcher _queries;

        public AccountController(ICommandDispatcher commands
            , IQueryDispatcher queries)
        {
            _commands = commands;
            _queries = queries;
        }

        [HttpGet("me")]
        [Authorize]
        public Task<UserResponse> GetMe(CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetCurrentUserQuery(), cancellationToken);

        [HttpPut("update-profile")]
        [Authorize]
        public Task<UserResponse> UpdateProfile([FromBody] UpdateProfileDto request, CancellationToken cancellationToken) =>
            _commands.SendAsync(new UpdateProfileCommand(request), cancellationToken);

        [HttpPost("upload-avatar")]
        [Authorize]
        public async Task<AvatarResponse> UploadAvatar(IFormFile? file, CancellationToken cancellationToken)
        {
            using var upload = file.ToFileUpload();
            return await _commands.SendAsync(new UploadAvatarCommand(upload), cancellationToken);
        }

        [HttpDelete("destroy-avatar")]
        [Authorize]
        public Task<AvatarResponse> DestroyAvatar(CancellationToken cancellationToken) =>
            _commands.SendAsync(new DestroyAvatarCommand(), cancellationToken);

        [HttpPost("register")]
        public Task<RegisterResponse> Register([FromBody] RegisterDto request, CancellationToken cancellationToken) =>
            _commands.SendAsync(new RegisterCommand(request), cancellationToken);

        [HttpPost("login")]
        public Task<UserResponse> Login([FromBody] LoginDto request, CancellationToken cancellationToken) =>
            _commands.SendAsync(new LoginCommand(request), cancellationToken);

        [HttpPost("change-password")]
        [Authorize]
        public Task<UserResponse> ChangePassword([FromBody] ChangePasswordDto request, CancellationToken cancellationToken) =>
            _commands.SendAsync(new ChangePasswordCommand(request), cancellationToken);
    }
}
