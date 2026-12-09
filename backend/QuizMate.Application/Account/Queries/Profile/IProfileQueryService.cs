using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Queries.Profile
{
    internal interface IProfileQueryService : IFeatureService
    {
        Task<UserResponse> GetCurrentAsync(CancellationToken cancellationToken);
    }
}
