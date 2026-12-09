using QuizMate.Application.Abstractions;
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

    public record UploadAvatarCommand(FileUpload? File) : ICommand<AvatarResponseDto>;

    public record DestroyAvatarCommand : ICommand<AvatarResponseDto>;

    internal sealed class RegisterHandler : ICommandHandler<RegisterCommand, NewUserDto>
    {
        private readonly IAccountService _service;

        public RegisterHandler(IAccountService service)
        {
            _service = service;
        }

        public Task<NewUserDto> HandleAsync(RegisterCommand command, CancellationToken cancellationToken) =>
            _service.RegisterAsync(command.Request, cancellationToken);
    }

    internal sealed class LoginHandler : ICommandHandler<LoginCommand, UserDto>
    {
        private readonly IAccountService _service;

        public LoginHandler(IAccountService service)
        {
            _service = service;
        }

        public Task<UserDto> HandleAsync(LoginCommand command, CancellationToken cancellationToken) =>
            _service.LoginAsync(command.Request, cancellationToken);
    }

    internal sealed class UpdateProfileHandler : ICommandHandler<UpdateProfileCommand, UserDto>
    {
        private readonly IAccountService _service;

        public UpdateProfileHandler(IAccountService service)
        {
            _service = service;
        }

        public Task<UserDto> HandleAsync(UpdateProfileCommand command, CancellationToken cancellationToken) =>
            _service.UpdateProfileAsync(command.Request, cancellationToken);
    }

    internal sealed class ChangePasswordHandler : ICommandHandler<ChangePasswordCommand, UserDto>
    {
        private readonly IAccountService _service;

        public ChangePasswordHandler(IAccountService service)
        {
            _service = service;
        }

        public Task<UserDto> HandleAsync(ChangePasswordCommand command, CancellationToken cancellationToken) =>
            _service.ChangePasswordAsync(command.Request, cancellationToken);
    }

    internal sealed class UploadAvatarHandler : ICommandHandler<UploadAvatarCommand, AvatarResponseDto>
    {
        private readonly IAccountService _service;

        public UploadAvatarHandler(IAccountService service)
        {
            _service = service;
        }

        public Task<AvatarResponseDto> HandleAsync(UploadAvatarCommand command, CancellationToken cancellationToken) =>
            _service.UploadAvatarAsync(command.File, cancellationToken);
    }

    internal sealed class DestroyAvatarHandler : ICommandHandler<DestroyAvatarCommand, AvatarResponseDto>
    {
        private readonly IAccountService _service;

        public DestroyAvatarHandler(IAccountService service)
        {
            _service = service;
        }

        public Task<AvatarResponseDto> HandleAsync(DestroyAvatarCommand command, CancellationToken cancellationToken) =>
            _service.DestroyAvatarAsync(cancellationToken);
    }
}
