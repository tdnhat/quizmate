using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Commands.Family
{
    internal interface IFamilyCommandService : IFeatureService
    {
        Task<FamilyInviteResponse> CreateInviteCodeAsync(CancellationToken cancellationToken);

        Task<ParentStudentLinkResponse> AcceptInviteAsync(AcceptFamilyInviteRequest request, CancellationToken cancellationToken);

        Task RevokeLinkAsync(int linkId, CancellationToken cancellationToken);
    }
}
