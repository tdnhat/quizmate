using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Commands.Family
{
    internal interface IManagedChildCommandService : IFeatureService
    {
        Task<ManagedChildResponse> CreateManagedChildAsync(CreateManagedChildRequest request, CancellationToken cancellationToken);

        Task ResetManagedChildPasswordAsync(int studentId, ResetManagedChildPasswordRequest request, CancellationToken cancellationToken);

        Task UpgradeManagedChildAsync(int studentId, UpgradeManagedChildRequest request, CancellationToken cancellationToken);

        Task CompleteManagedChildUpgradeAsync(CompleteManagedChildUpgradeRequest request, CancellationToken cancellationToken);
    }
}
