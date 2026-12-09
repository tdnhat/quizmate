using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Account;
using QuizMate.Contracts.Account.Register;

namespace QuizMate.Application.Account
{
    public record RegisterCommand(RegisterDto Request) : ICommand<NewUserDto>;

    /// <summary>Checks the credentials and returns the profile with a new token.</summary>
    public record LoginCommand(LoginDto Request) : ICommand<UserDto>;

    public record UpdateProfileCommand(UpdateProfileDto Request) : ICommand<UserDto>;

    public record ChangePasswordCommand(ChangePasswordDto Request) : ICommand<UserDto>;

    public record UploadAvatarCommand(IFormFile? File) : ICommand<AvatarResponseDto>;

    public record DestroyAvatarCommand : ICommand<AvatarResponseDto>;

    internal sealed class RegisterHandler : ICommandHandler<RegisterCommand, NewUserDto>
    {
        private readonly AccountService _service;

        public RegisterHandler(AccountService service)
        {
            _service = service;
        }

        public Task<NewUserDto> HandleAsync(RegisterCommand command, CancellationToken cancellationToken) =>
            _service.RegisterAsync(command.Request);
    }

    internal sealed class LoginHandler : ICommandHandler<LoginCommand, UserDto>
    {
        private readonly AccountService _service;

        public LoginHandler(AccountService service)
        {
            _service = service;
        }

        public Task<UserDto> HandleAsync(LoginCommand command, CancellationToken cancellationToken) =>
            _service.LoginAsync(command.Request);
    }

    internal sealed class UpdateProfileHandler : ICommandHandler<UpdateProfileCommand, UserDto>
    {
        private readonly AccountService _service;

        public UpdateProfileHandler(AccountService service)
        {
            _service = service;
        }

        public Task<UserDto> HandleAsync(UpdateProfileCommand command, CancellationToken cancellationToken) =>
            _service.UpdateProfileAsync(command.Request);
    }

    internal sealed class ChangePasswordHandler : ICommandHandler<ChangePasswordCommand, UserDto>
    {
        private readonly AccountService _service;

        public ChangePasswordHandler(AccountService service)
        {
            _service = service;
        }

        public Task<UserDto> HandleAsync(ChangePasswordCommand command, CancellationToken cancellationToken) =>
            _service.ChangePasswordAsync(command.Request);
    }

    internal sealed class UploadAvatarHandler : ICommandHandler<UploadAvatarCommand, AvatarResponseDto>
    {
        private readonly AccountService _service;

        public UploadAvatarHandler(AccountService service)
        {
            _service = service;
        }

        public Task<AvatarResponseDto> HandleAsync(UploadAvatarCommand command, CancellationToken cancellationToken) =>
            _service.UploadAvatarAsync(command.File, cancellationToken);
    }

    internal sealed class DestroyAvatarHandler : ICommandHandler<DestroyAvatarCommand, AvatarResponseDto>
    {
        private readonly AccountService _service;

        public DestroyAvatarHandler(AccountService service)
        {
            _service = service;
        }

        public Task<AvatarResponseDto> HandleAsync(DestroyAvatarCommand command, CancellationToken cancellationToken) =>
            _service.DestroyAvatarAsync();
    }
}
