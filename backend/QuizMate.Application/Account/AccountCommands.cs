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

    internal sealed class RegisterHandler(AccountService service) : ICommandHandler<RegisterCommand, NewUserDto>
    {
        public Task<NewUserDto> HandleAsync(RegisterCommand command, CancellationToken cancellationToken) =>
            service.RegisterAsync(command.Request);
    }

    internal sealed class LoginHandler(AccountService service) : ICommandHandler<LoginCommand, UserDto>
    {
        public Task<UserDto> HandleAsync(LoginCommand command, CancellationToken cancellationToken) =>
            service.LoginAsync(command.Request);
    }

    internal sealed class UpdateProfileHandler(AccountService service) : ICommandHandler<UpdateProfileCommand, UserDto>
    {
        public Task<UserDto> HandleAsync(UpdateProfileCommand command, CancellationToken cancellationToken) =>
            service.UpdateProfileAsync(command.Request);
    }

    internal sealed class ChangePasswordHandler(AccountService service) : ICommandHandler<ChangePasswordCommand, UserDto>
    {
        public Task<UserDto> HandleAsync(ChangePasswordCommand command, CancellationToken cancellationToken) =>
            service.ChangePasswordAsync(command.Request);
    }

    internal sealed class UploadAvatarHandler(AccountService service) : ICommandHandler<UploadAvatarCommand, AvatarResponseDto>
    {
        public Task<AvatarResponseDto> HandleAsync(UploadAvatarCommand command, CancellationToken cancellationToken) =>
            service.UploadAvatarAsync(command.File, cancellationToken);
    }

    internal sealed class DestroyAvatarHandler(AccountService service) : ICommandHandler<DestroyAvatarCommand, AvatarResponseDto>
    {
        public Task<AvatarResponseDto> HandleAsync(DestroyAvatarCommand command, CancellationToken cancellationToken) =>
            service.DestroyAvatarAsync();
    }
}
