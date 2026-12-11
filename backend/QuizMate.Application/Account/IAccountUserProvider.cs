using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Entities;

namespace QuizMate.Application.Account
{
    /// <summary>Account-area reads shared by the Auth and Profile features.</summary>
    internal interface IAccountUserProvider : IFeatureService
    {
        /// <summary>Loads the signed-in user. Throws <c>UnauthorizedException</c> when the account no longer exists.</summary>
        Task<AppUser> GetCurrentAsync(CancellationToken cancellationToken);

        /// <summary>Issues a fresh token and projects the profile; the role field prefers Admin when assigned alongside User.</summary>
        Task<UserResponse> ToUserResponseAsync(AppUser user, CancellationToken cancellationToken);
    }
}
