using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Commands.Profile
{
    public record UpdateProfileCommand(UpdateProfileRequest Request) : ICommand<int>;

    internal sealed class UpdateProfileCommandHandler
        : ICommandHandler<UpdateProfileCommand, int>
    {
        private readonly IProfileCommandService _service;

        public UpdateProfileCommandHandler(IProfileCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(UpdateProfileCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.Request, cancellationToken);
    }

    /// <summary>Rotates the security stamp, revoking every earlier token, and returns a fresh token for the caller.</summary>
    public record ChangePasswordCommand(ChangePasswordRequest Request) : ICommand<UserResponse>;

    internal sealed class ChangePasswordCommandHandler
        : ICommandHandler<ChangePasswordCommand, UserResponse>
    {
        private readonly IProfileCommandService _service;

        public ChangePasswordCommandHandler(IProfileCommandService service)
        {
            _service = service;
        }

        public Task<UserResponse> HandleAsync(ChangePasswordCommand command, CancellationToken cancellationToken) =>
            _service.ChangePasswordAsync(command.Request, cancellationToken);
    }

    public record UploadAvatarCommand(FileUpload? File) : ICommand<AvatarResponse>;

    internal sealed class UploadAvatarCommandHandler
        : ICommandHandler<UploadAvatarCommand, AvatarResponse>
    {
        private readonly IProfileCommandService _service;

        public UploadAvatarCommandHandler(IProfileCommandService service)
        {
            _service = service;
        }

        public Task<AvatarResponse> HandleAsync(UploadAvatarCommand command, CancellationToken cancellationToken) =>
            _service.UploadAvatarAsync(command.File, cancellationToken);
    }

    public record DestroyAvatarCommand : ICommand<AvatarResponse>;

    internal sealed class DestroyAvatarCommandHandler
        : ICommandHandler<DestroyAvatarCommand, AvatarResponse>
    {
        private readonly IProfileCommandService _service;

        public DestroyAvatarCommandHandler(IProfileCommandService service)
        {
            _service = service;
        }

        public Task<AvatarResponse> HandleAsync(DestroyAvatarCommand command, CancellationToken cancellationToken) =>
            _service.DestroyAvatarAsync(cancellationToken);
    }
}
