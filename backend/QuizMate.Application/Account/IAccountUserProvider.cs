using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Entities;

namespace QuizMate.Application.Account
{
    internal interface IAccountUserProvider : IFeatureService
    {
        Task<AppUser> GetCurrentAsync(CancellationToken cancellationToken);

        Task<UserResponse> ToUserResponseAsync(AppUser user, CancellationToken cancellationToken);
    }
}
