using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Queries.Family
{
    internal interface IFamilyQueryService : IFeatureService
    {
        Task<List<LinkedChildResponse>> ListChildrenAsync(CancellationToken cancellationToken);

        Task<List<LinkedParentResponse>> ListParentsAsync(CancellationToken cancellationToken);
    }
}
