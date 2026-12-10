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

    public record ActivatePersonaCommand(ActivatePersonaRequest Request) : ICommand<UserResponse>;

    internal sealed class ActivatePersonaCommandHandler
        : ICommandHandler<ActivatePersonaCommand, UserResponse>
    {
        private readonly IProfileCommandService _service;

        public ActivatePersonaCommandHandler(IProfileCommandService service)
        {
            _service = service;
        }

        public Task<UserResponse> HandleAsync(ActivatePersonaCommand command, CancellationToken cancellationToken) =>
            _service.ActivatePersonaAsync(command.Request, cancellationToken);
    }

    public record SetDefaultPersonaCommand(SetDefaultPersonaRequest Request) : ICommand;

    internal sealed class SetDefaultPersonaCommandHandler
        : ICommandHandler<SetDefaultPersonaCommand, Unit>
    {
        private readonly IProfileCommandService _service;

        public SetDefaultPersonaCommandHandler(IProfileCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(SetDefaultPersonaCommand command, CancellationToken cancellationToken)
        {
            await _service.SetDefaultPersonaAsync(command.Request, cancellationToken);
            return Unit.Value;
        }
    }

    public record UpdateStudentProfileCommand(UpdateStudentProfileRequest Request) : ICommand;

    internal sealed class UpdateStudentProfileCommandHandler
        : ICommandHandler<UpdateStudentProfileCommand, Unit>
    {
        private readonly IProfileCommandService _service;

        public UpdateStudentProfileCommandHandler(IProfileCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(UpdateStudentProfileCommand command, CancellationToken cancellationToken)
        {
            await _service.UpdateStudentProfileAsync(command.Request, cancellationToken);
            return Unit.Value;
        }
    }

    public record UpdateTeacherProfileCommand(UpdateTeacherProfileRequest Request) : ICommand;

    internal sealed class UpdateTeacherProfileCommandHandler
        : ICommandHandler<UpdateTeacherProfileCommand, Unit>
    {
        private readonly IProfileCommandService _service;

        public UpdateTeacherProfileCommandHandler(IProfileCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(UpdateTeacherProfileCommand command, CancellationToken cancellationToken)
        {
            await _service.UpdateTeacherProfileAsync(command.Request, cancellationToken);
            return Unit.Value;
        }
    }
}
