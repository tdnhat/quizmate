using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Commands.Family
{
    public record CreateFamilyInviteCommand : ICommand<FamilyInviteResponse>;

    internal sealed class CreateFamilyInviteCommandHandler
        : ICommandHandler<CreateFamilyInviteCommand, FamilyInviteResponse>
    {
        private readonly IFamilyCommandService _service;

        public CreateFamilyInviteCommandHandler(IFamilyCommandService service)
        {
            _service = service;
        }

        public Task<FamilyInviteResponse> HandleAsync(CreateFamilyInviteCommand command, CancellationToken cancellationToken) =>
            _service.CreateInviteCodeAsync(cancellationToken);
    }

    public record AcceptFamilyInviteCommand(AcceptFamilyInviteRequest Request) : ICommand<ParentStudentLinkResponse>;

    internal sealed class AcceptFamilyInviteCommandHandler
        : ICommandHandler<AcceptFamilyInviteCommand, ParentStudentLinkResponse>
    {
        private readonly IFamilyCommandService _service;

        public AcceptFamilyInviteCommandHandler(IFamilyCommandService service)
        {
            _service = service;
        }

        public Task<ParentStudentLinkResponse> HandleAsync(AcceptFamilyInviteCommand command, CancellationToken cancellationToken) =>
            _service.AcceptInviteAsync(command.Request, cancellationToken);
    }

    public record CreateManagedChildCommand(CreateManagedChildRequest Request) : ICommand<ManagedChildResponse>;

    internal sealed class CreateManagedChildCommandHandler
        : ICommandHandler<CreateManagedChildCommand, ManagedChildResponse>
    {
        private readonly IFamilyCommandService _service;

        public CreateManagedChildCommandHandler(IFamilyCommandService service)
        {
            _service = service;
        }

        public Task<ManagedChildResponse> HandleAsync(CreateManagedChildCommand command, CancellationToken cancellationToken) =>
            _service.CreateManagedChildAsync(command.Request, cancellationToken);
    }

    public record ResetManagedChildPasswordCommand(int StudentId, ResetManagedChildPasswordRequest Request) : ICommand;

    internal sealed class ResetManagedChildPasswordCommandHandler
        : ICommandHandler<ResetManagedChildPasswordCommand, Unit>
    {
        private readonly IFamilyCommandService _service;

        public ResetManagedChildPasswordCommandHandler(IFamilyCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(ResetManagedChildPasswordCommand command, CancellationToken cancellationToken)
        {
            await _service.ResetManagedChildPasswordAsync(command.StudentId, command.Request, cancellationToken);
            return Unit.Value;
        }
    }

    public record UpgradeManagedChildCommand(int StudentId, UpgradeManagedChildRequest Request) : ICommand;

    internal sealed class UpgradeManagedChildCommandHandler
        : ICommandHandler<UpgradeManagedChildCommand, Unit>
    {
        private readonly IFamilyCommandService _service;

        public UpgradeManagedChildCommandHandler(IFamilyCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(UpgradeManagedChildCommand command, CancellationToken cancellationToken)
        {
            await _service.UpgradeManagedChildAsync(command.StudentId, command.Request, cancellationToken);
            return Unit.Value;
        }
    }

    public record RevokeFamilyLinkCommand(int LinkId) : ICommand;

    internal sealed class RevokeFamilyLinkCommandHandler
        : ICommandHandler<RevokeFamilyLinkCommand, Unit>
    {
        private readonly IFamilyCommandService _service;

        public RevokeFamilyLinkCommandHandler(IFamilyCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(RevokeFamilyLinkCommand command, CancellationToken cancellationToken)
        {
            await _service.RevokeLinkAsync(command.LinkId, cancellationToken);
            return Unit.Value;
        }
    }
}
