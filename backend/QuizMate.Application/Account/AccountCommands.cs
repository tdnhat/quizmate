using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Account;
using QuizMate.Contracts.Account.Register;

namespace QuizMate.Application.Account
{
    public record RegisterCommand(RegisterDto Request) : ICommand<RegisterResponse>;

    /// <summary>Checks the credentials and returns the profile with a new token.</summary>
    public record LoginCommand(LoginDto Request) : ICommand<UserResponse>;

    public record UpdateProfileCommand(UpdateProfileDto Request) : ICommand<UserResponse>;

    public record ChangePasswordCommand(ChangePasswordDto Request) : ICommand<UserResponse>;

    public record UploadAvatarCommand(FileUpload? File) : ICommand<AvatarResponse>;

    public record DestroyAvatarCommand : ICommand<AvatarResponse>;

    internal sealed class RegisterHandler : ICommandHandler<RegisterCommand, RegisterResponse>
    {
        private readonly IAccountService _service;

        public RegisterHandler(IAccountService service)
        {
            _service = service;
        }

        public Task<RegisterResponse> HandleAsync(RegisterCommand command, CancellationToken cancellationToken) =>
            _service.RegisterAsync(command.Request, cancellationToken);
    }

    internal sealed class LoginHandler : ICommandHandler<LoginCommand, UserResponse>
    {
        private readonly IAccountService _service;

        public LoginHandler(IAccountService service)
        {
            _service = service;
        }

        public Task<UserResponse> HandleAsync(LoginCommand command, CancellationToken cancellationToken) =>
            _service.LoginAsync(command.Request, cancellationToken);
    }

    internal sealed class UpdateProfileHandler : ICommandHandler<UpdateProfileCommand, UserResponse>
    {
        private readonly IAccountService _service;

        public UpdateProfileHandler(IAccountService service)
        {
            _service = service;
        }

        public Task<UserResponse> HandleAsync(UpdateProfileCommand command, CancellationToken cancellationToken) =>
            _service.UpdateProfileAsync(command.Request, cancellationToken);
    }

    internal sealed class ChangePasswordHandler : ICommandHandler<ChangePasswordCommand, UserResponse>
    {
        private readonly IAccountService _service;

        public ChangePasswordHandler(IAccountService service)
        {
            _service = service;
        }

        public Task<UserResponse> HandleAsync(ChangePasswordCommand command, CancellationToken cancellationToken) =>
            _service.ChangePasswordAsync(command.Request, cancellationToken);
    }

    internal sealed class UploadAvatarHandler : ICommandHandler<UploadAvatarCommand, AvatarResponse>
    {
        private readonly IAccountService _service;

        public UploadAvatarHandler(IAccountService service)
        {
            _service = service;
        }

        public Task<AvatarResponse> HandleAsync(UploadAvatarCommand command, CancellationToken cancellationToken) =>
            _service.UploadAvatarAsync(command.File, cancellationToken);
    }

    internal sealed class DestroyAvatarHandler : ICommandHandler<DestroyAvatarCommand, AvatarResponse>
    {
        private readonly IAccountService _service;

        public DestroyAvatarHandler(IAccountService service)
        {
            _service = service;
        }

        public Task<AvatarResponse> HandleAsync(DestroyAvatarCommand command, CancellationToken cancellationToken) =>
            _service.DestroyAvatarAsync(cancellationToken);
    }
}
