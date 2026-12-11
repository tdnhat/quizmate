using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Commands.Family
{
    internal interface IFamilyCommandService : IFeatureService
    {
        Task<FamilyInviteResponse> CreateInviteCodeAsync(CancellationToken cancellationToken);

        Task<ParentStudentLinkResponse> AcceptInviteAsync(AcceptFamilyInviteRequest request, CancellationToken cancellationToken);

        Task<ManagedChildResponse> CreateManagedChildAsync(CreateManagedChildRequest request, CancellationToken cancellationToken);

        Task ResetManagedChildPasswordAsync(int studentId, ResetManagedChildPasswordRequest request, CancellationToken cancellationToken);

        Task UpgradeManagedChildAsync(int studentId, UpgradeManagedChildRequest request, CancellationToken cancellationToken);

        Task CompleteManagedChildUpgradeAsync(CompleteManagedChildUpgradeRequest request, CancellationToken cancellationToken);

        Task RevokeLinkAsync(int linkId, CancellationToken cancellationToken);
    }
}
