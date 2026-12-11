using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Queries.Profile
{
    internal sealed class ProfileQueryService : IProfileQueryService
    {
        private readonly IAccountUserProvider _accountUserProvider;

        public ProfileQueryService(IAccountUserProvider accountUserProvider)
        {
            _accountUserProvider = accountUserProvider;
        }

        public async Task<UserResponse> GetCurrentAsync(CancellationToken cancellationToken)
        {
            var user = await _accountUserProvider.GetCurrentAsync(cancellationToken);
            return await _accountUserProvider.ToUserResponseAsync(user, cancellationToken);
        }
    }
}
