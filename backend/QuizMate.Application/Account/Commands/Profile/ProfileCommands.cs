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
        private readonly IProfileCommandService _profileCommandService;

        public UpdateProfileCommandHandler(IProfileCommandService profileCommandService)
        {
            _profileCommandService = profileCommandService;
        }

        public Task<int> HandleAsync(UpdateProfileCommand command, CancellationToken cancellationToken) =>
            _profileCommandService.UpdateAsync(command.Request, cancellationToken);
    }

    public record ChangePasswordCommand(ChangePasswordRequest Request) : ICommand<UserResponse>;

    internal sealed class ChangePasswordCommandHandler
        : ICommandHandler<ChangePasswordCommand, UserResponse>
    {
        private readonly IProfileCommandService _profileCommandService;

        public ChangePasswordCommandHandler(IProfileCommandService profileCommandService)
        {
            _profileCommandService = profileCommandService;
        }

        public Task<UserResponse> HandleAsync(ChangePasswordCommand command, CancellationToken cancellationToken) =>
            _profileCommandService.ChangePasswordAsync(command.Request, cancellationToken);
    }

    public record UploadAvatarCommand(FileUpload? File) : ICommand<AvatarResponse>;

    internal sealed class UploadAvatarCommandHandler
        : ICommandHandler<UploadAvatarCommand, AvatarResponse>
    {
        private readonly IProfileCommandService _profileCommandService;

        public UploadAvatarCommandHandler(IProfileCommandService profileCommandService)
        {
            _profileCommandService = profileCommandService;
        }

        public Task<AvatarResponse> HandleAsync(UploadAvatarCommand command, CancellationToken cancellationToken) =>
            _profileCommandService.UploadAvatarAsync(command.File, cancellationToken);
    }

    public record DestroyAvatarCommand : ICommand<AvatarResponse>;

    internal sealed class DestroyAvatarCommandHandler
        : ICommandHandler<DestroyAvatarCommand, AvatarResponse>
    {
        private readonly IProfileCommandService _profileCommandService;

        public DestroyAvatarCommandHandler(IProfileCommandService profileCommandService)
        {
            _profileCommandService = profileCommandService;
        }

        public Task<AvatarResponse> HandleAsync(DestroyAvatarCommand command, CancellationToken cancellationToken) =>
            _profileCommandService.DestroyAvatarAsync(cancellationToken);
    }

    public record ActivatePersonaCommand(ActivatePersonaRequest Request) : ICommand<UserResponse>;

    internal sealed class ActivatePersonaCommandHandler
        : ICommandHandler<ActivatePersonaCommand, UserResponse>
    {
        private readonly IProfileCommandService _profileCommandService;

        public ActivatePersonaCommandHandler(IProfileCommandService profileCommandService)
        {
            _profileCommandService = profileCommandService;
        }

        public Task<UserResponse> HandleAsync(ActivatePersonaCommand command, CancellationToken cancellationToken) =>
            _profileCommandService.ActivatePersonaAsync(command.Request, cancellationToken);
    }

    public record SetDefaultPersonaCommand(SetDefaultPersonaRequest Request) : ICommand;

    internal sealed class SetDefaultPersonaCommandHandler
        : ICommandHandler<SetDefaultPersonaCommand, Unit>
    {
        private readonly IProfileCommandService _profileCommandService;

        public SetDefaultPersonaCommandHandler(IProfileCommandService profileCommandService)
        {
            _profileCommandService = profileCommandService;
        }

        public async Task<Unit> HandleAsync(SetDefaultPersonaCommand command, CancellationToken cancellationToken)
        {
            await _profileCommandService.SetDefaultPersonaAsync(command.Request, cancellationToken);
            return Unit.Value;
        }
    }

    public record UpdateStudentProfileCommand(UpdateStudentProfileRequest Request) : ICommand;

    internal sealed class UpdateStudentProfileCommandHandler
        : ICommandHandler<UpdateStudentProfileCommand, Unit>
    {
        private readonly IProfileCommandService _profileCommandService;

        public UpdateStudentProfileCommandHandler(IProfileCommandService profileCommandService)
        {
            _profileCommandService = profileCommandService;
        }

        public async Task<Unit> HandleAsync(UpdateStudentProfileCommand command, CancellationToken cancellationToken)
        {
            await _profileCommandService.UpdateStudentProfileAsync(command.Request, cancellationToken);
            return Unit.Value;
        }
    }

    public record UpdateTeacherProfileCommand(UpdateTeacherProfileRequest Request) : ICommand;

    internal sealed class UpdateTeacherProfileCommandHandler
        : ICommandHandler<UpdateTeacherProfileCommand, Unit>
    {
        private readonly IProfileCommandService _profileCommandService;

        public UpdateTeacherProfileCommandHandler(IProfileCommandService profileCommandService)
        {
            _profileCommandService = profileCommandService;
        }

        public async Task<Unit> HandleAsync(UpdateTeacherProfileCommand command, CancellationToken cancellationToken)
        {
            await _profileCommandService.UpdateTeacherProfileAsync(command.Request, cancellationToken);
            return Unit.Value;
        }
    }
}
