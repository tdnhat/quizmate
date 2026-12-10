using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Classrooms.Requests;
using QuizMate.Contracts.Classrooms.Responses;

namespace QuizMate.Application.Classrooms.Commands.Classrooms
{
    public record CreateClassroomCommand(CreateClassroomRequest Request) : ICommand<int>;

    internal sealed class CreateClassroomCommandHandler
        : ICommandHandler<CreateClassroomCommand, int>
    {
        private readonly IClassroomCommandService _service;

        public CreateClassroomCommandHandler(IClassroomCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(CreateClassroomCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.Request, cancellationToken);
    }

    public record UpdateClassroomCommand(int Id, UpdateClassroomRequest Request) : ICommand<int>;

    internal sealed class UpdateClassroomCommandHandler
        : ICommandHandler<UpdateClassroomCommand, int>
    {
        private readonly IClassroomCommandService _service;

        public UpdateClassroomCommandHandler(IClassroomCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(UpdateClassroomCommand command, CancellationToken cancellationToken) =>
            _service.UpdateAsync(command.Id, command.Request, cancellationToken);
    }

    public record RegenerateClassroomJoinCodeCommand(int Id) : ICommand<string>;

    internal sealed class RegenerateClassroomJoinCodeCommandHandler
        : ICommandHandler<RegenerateClassroomJoinCodeCommand, string>
    {
        private readonly IClassroomCommandService _service;

        public RegenerateClassroomJoinCodeCommandHandler(IClassroomCommandService service)
        {
            _service = service;
        }

        public Task<string> HandleAsync(RegenerateClassroomJoinCodeCommand command, CancellationToken cancellationToken) =>
            _service.RegenerateJoinCodeAsync(command.Id, cancellationToken);
    }

    public record ArchiveClassroomCommand(int Id) : ICommand<int>;

    internal sealed class ArchiveClassroomCommandHandler
        : ICommandHandler<ArchiveClassroomCommand, int>
    {
        private readonly IClassroomCommandService _service;

        public ArchiveClassroomCommandHandler(IClassroomCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(ArchiveClassroomCommand command, CancellationToken cancellationToken) =>
            _service.ArchiveAsync(command.Id, cancellationToken);
    }

    public record ReactivateClassroomCommand(int Id) : ICommand<int>;

    internal sealed class ReactivateClassroomCommandHandler
        : ICommandHandler<ReactivateClassroomCommand, int>
    {
        private readonly IClassroomCommandService _service;

        public ReactivateClassroomCommandHandler(IClassroomCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(ReactivateClassroomCommand command, CancellationToken cancellationToken) =>
            _service.ReactivateAsync(command.Id, cancellationToken);
    }

    public record DeleteClassroomCommand(int Id) : ICommand;

    internal sealed class DeleteClassroomCommandHandler
        : ICommandHandler<DeleteClassroomCommand, Unit>
    {
        private readonly IClassroomCommandService _service;

        public DeleteClassroomCommandHandler(IClassroomCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DeleteClassroomCommand command, CancellationToken cancellationToken)
        {
            await _service.DeleteAsync(command.Id, cancellationToken);
            return Unit.Value;
        }
    }

    public record JoinClassroomCommand(JoinClassroomRequest Request) : ICommand<JoinClassroomResponse>;

    internal sealed class JoinClassroomCommandHandler
        : ICommandHandler<JoinClassroomCommand, JoinClassroomResponse>
    {
        private readonly IClassroomCommandService _service;

        public JoinClassroomCommandHandler(IClassroomCommandService service)
        {
            _service = service;
        }

        public Task<JoinClassroomResponse> HandleAsync(JoinClassroomCommand command, CancellationToken cancellationToken) =>
            _service.JoinByCodeAsync(command.Request, cancellationToken);
    }

    public record ApproveClassroomMemberCommand(int ClassroomId, int StudentId) : ICommand;

    internal sealed class ApproveClassroomMemberCommandHandler
        : ICommandHandler<ApproveClassroomMemberCommand, Unit>
    {
        private readonly IClassroomCommandService _service;

        public ApproveClassroomMemberCommandHandler(IClassroomCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(ApproveClassroomMemberCommand command, CancellationToken cancellationToken)
        {
            await _service.ApproveMemberAsync(command.ClassroomId, command.StudentId, cancellationToken);
            return Unit.Value;
        }
    }

    public record RemoveClassroomMemberCommand(int ClassroomId, int StudentId) : ICommand;

    internal sealed class RemoveClassroomMemberCommandHandler
        : ICommandHandler<RemoveClassroomMemberCommand, Unit>
    {
        private readonly IClassroomCommandService _service;

        public RemoveClassroomMemberCommandHandler(IClassroomCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(RemoveClassroomMemberCommand command, CancellationToken cancellationToken)
        {
            await _service.RemoveMemberAsync(command.ClassroomId, command.StudentId, cancellationToken);
            return Unit.Value;
        }
    }

    public record CreateClassroomGroupCommand(int ClassroomId, CreateClassroomGroupRequest Request) : ICommand<int>;

    internal sealed class CreateClassroomGroupCommandHandler
        : ICommandHandler<CreateClassroomGroupCommand, int>
    {
        private readonly IClassroomCommandService _service;

        public CreateClassroomGroupCommandHandler(IClassroomCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(CreateClassroomGroupCommand command, CancellationToken cancellationToken) =>
            _service.CreateGroupAsync(command.ClassroomId, command.Request, cancellationToken);
    }

    public record UpdateClassroomGroupCommand(int ClassroomId, int GroupId, UpdateClassroomGroupRequest Request) : ICommand<int>;

    internal sealed class UpdateClassroomGroupCommandHandler
        : ICommandHandler<UpdateClassroomGroupCommand, int>
    {
        private readonly IClassroomCommandService _service;

        public UpdateClassroomGroupCommandHandler(IClassroomCommandService service)
        {
            _service = service;
        }

        public Task<int> HandleAsync(UpdateClassroomGroupCommand command, CancellationToken cancellationToken) =>
            _service.UpdateGroupAsync(command.ClassroomId, command.GroupId, command.Request, cancellationToken);
    }

    public record SetClassroomGroupMembersCommand(int ClassroomId, int GroupId, SetClassroomGroupMembersRequest Request) : ICommand;

    internal sealed class SetClassroomGroupMembersCommandHandler
        : ICommandHandler<SetClassroomGroupMembersCommand, Unit>
    {
        private readonly IClassroomCommandService _service;

        public SetClassroomGroupMembersCommandHandler(IClassroomCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(SetClassroomGroupMembersCommand command, CancellationToken cancellationToken)
        {
            await _service.SetGroupMembersAsync(command.ClassroomId, command.GroupId, command.Request, cancellationToken);
            return Unit.Value;
        }
    }

    public record DeleteClassroomGroupCommand(int ClassroomId, int GroupId) : ICommand;

    internal sealed class DeleteClassroomGroupCommandHandler
        : ICommandHandler<DeleteClassroomGroupCommand, Unit>
    {
        private readonly IClassroomCommandService _service;

        public DeleteClassroomGroupCommandHandler(IClassroomCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DeleteClassroomGroupCommand command, CancellationToken cancellationToken)
        {
            await _service.DeleteGroupAsync(command.ClassroomId, command.GroupId, cancellationToken);
            return Unit.Value;
        }
    }
}
