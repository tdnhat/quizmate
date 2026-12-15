using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Commands.Family
{
    public record CreateFamilyInviteCommand : ICommand<FamilyInviteResponse>;

    internal sealed class CreateFamilyInviteCommandHandler
        : ICommandHandler<CreateFamilyInviteCommand, FamilyInviteResponse>
    {
        private readonly IFamilyCommandService _familyCommandService;

        public CreateFamilyInviteCommandHandler(IFamilyCommandService familyCommandService)
        {
            _familyCommandService = familyCommandService;
        }

        public Task<FamilyInviteResponse> HandleAsync(CreateFamilyInviteCommand command, CancellationToken cancellationToken) =>
            _familyCommandService.CreateInviteCodeAsync(cancellationToken);
    }

    public record AcceptFamilyInviteCommand(AcceptFamilyInviteRequest Request) : ICommand<ParentStudentLinkResponse>;

    internal sealed class AcceptFamilyInviteCommandHandler
        : ICommandHandler<AcceptFamilyInviteCommand, ParentStudentLinkResponse>
    {
        private readonly IFamilyCommandService _familyCommandService;

        public AcceptFamilyInviteCommandHandler(IFamilyCommandService familyCommandService)
        {
            _familyCommandService = familyCommandService;
        }

        public Task<ParentStudentLinkResponse> HandleAsync(AcceptFamilyInviteCommand command, CancellationToken cancellationToken) =>
            _familyCommandService.AcceptInviteAsync(command.Request, cancellationToken);
    }

    public record CreateManagedChildCommand(CreateManagedChildRequest Request) : ICommand<ManagedChildResponse>;

    internal sealed class CreateManagedChildCommandHandler
        : ICommandHandler<CreateManagedChildCommand, ManagedChildResponse>
    {
        private readonly IManagedChildCommandService _managedChildCommandService;

        public CreateManagedChildCommandHandler(IManagedChildCommandService managedChildCommandService)
        {
            _managedChildCommandService = managedChildCommandService;
        }

        public Task<ManagedChildResponse> HandleAsync(CreateManagedChildCommand command, CancellationToken cancellationToken) =>
            _managedChildCommandService.CreateManagedChildAsync(command.Request, cancellationToken);
    }

    public record ResetManagedChildPasswordCommand(int StudentId, ResetManagedChildPasswordRequest Request) : ICommand;

    internal sealed class ResetManagedChildPasswordCommandHandler
        : ICommandHandler<ResetManagedChildPasswordCommand, Unit>
    {
        private readonly IManagedChildCommandService _managedChildCommandService;

        public ResetManagedChildPasswordCommandHandler(IManagedChildCommandService managedChildCommandService)
        {
            _managedChildCommandService = managedChildCommandService;
        }

        public async Task<Unit> HandleAsync(ResetManagedChildPasswordCommand command, CancellationToken cancellationToken)
        {
            await _managedChildCommandService.ResetManagedChildPasswordAsync(command.StudentId, command.Request, cancellationToken);
            return Unit.Value;
        }
    }

    public record UpgradeManagedChildCommand(int StudentId, UpgradeManagedChildRequest Request) : ICommand;

    internal sealed class UpgradeManagedChildCommandHandler
        : ICommandHandler<UpgradeManagedChildCommand, Unit>
    {
        private readonly IManagedChildCommandService _managedChildCommandService;

        public UpgradeManagedChildCommandHandler(IManagedChildCommandService managedChildCommandService)
        {
            _managedChildCommandService = managedChildCommandService;
        }

        public async Task<Unit> HandleAsync(UpgradeManagedChildCommand command, CancellationToken cancellationToken)
        {
            await _managedChildCommandService.UpgradeManagedChildAsync(command.StudentId, command.Request, cancellationToken);
            return Unit.Value;
        }
    }

    public record CompleteManagedChildUpgradeCommand(CompleteManagedChildUpgradeRequest Request) : ICommand;

    internal sealed class CompleteManagedChildUpgradeCommandHandler
        : ICommandHandler<CompleteManagedChildUpgradeCommand, Unit>
    {
        private readonly IManagedChildCommandService _managedChildCommandService;

        public CompleteManagedChildUpgradeCommandHandler(IManagedChildCommandService managedChildCommandService)
        {
            _managedChildCommandService = managedChildCommandService;
        }

        public async Task<Unit> HandleAsync(CompleteManagedChildUpgradeCommand command, CancellationToken cancellationToken)
        {
            await _managedChildCommandService.CompleteManagedChildUpgradeAsync(command.Request, cancellationToken);
            return Unit.Value;
        }
    }

    public record RevokeFamilyLinkCommand(int LinkId) : ICommand;

    internal sealed class RevokeFamilyLinkCommandHandler
        : ICommandHandler<RevokeFamilyLinkCommand, Unit>
    {
        private readonly IFamilyCommandService _familyCommandService;

        public RevokeFamilyLinkCommandHandler(IFamilyCommandService familyCommandService)
        {
            _familyCommandService = familyCommandService;
        }

        public async Task<Unit> HandleAsync(RevokeFamilyLinkCommand command, CancellationToken cancellationToken)
        {
            await _familyCommandService.RevokeLinkAsync(command.LinkId, cancellationToken);
            return Unit.Value;
        }
    }
}
