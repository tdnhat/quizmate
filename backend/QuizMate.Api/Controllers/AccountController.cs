using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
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
        public async Task<IActionResult> GetMe(CancellationToken cancellationToken) =>
            Ok(await _queries.QueryAsync(new GetCurrentUserQuery(), cancellationToken));

        [HttpPut("update-profile")]
        [Authorize]
        public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDto request, CancellationToken cancellationToken) =>
            Ok(await _commands.SendAsync(new UpdateProfileCommand(request), cancellationToken));

        [HttpPost("upload-avatar")]
        [Authorize]
        public async Task<IActionResult> UploadAvatar(IFormFile file, CancellationToken cancellationToken) =>
            Ok(await _commands.SendAsync(new UploadAvatarCommand(file), cancellationToken));

        [HttpDelete("destroy-avatar")]
        [Authorize]
        public async Task<IActionResult> DestroyAvatar(CancellationToken cancellationToken) =>
            Ok(await _commands.SendAsync(new DestroyAvatarCommand(), cancellationToken));

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterDto request, CancellationToken cancellationToken) =>
            Ok(await _commands.SendAsync(new RegisterCommand(request), cancellationToken));

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto request, CancellationToken cancellationToken) =>
            Ok(await _commands.SendAsync(new LoginCommand(request), cancellationToken));

        [HttpPost("change-password")]
        [Authorize]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto request, CancellationToken cancellationToken) =>
            Ok(await _commands.SendAsync(new ChangePasswordCommand(request), cancellationToken));
    }
}
