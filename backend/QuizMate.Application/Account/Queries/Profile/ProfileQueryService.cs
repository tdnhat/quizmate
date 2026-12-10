using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Queries.Profile
{
    internal sealed class ProfileQueryService : IProfileQueryService
    {
        private readonly IAccountUserReader _accountUsers;

        public ProfileQueryService(IAccountUserReader accountUsers)
        {
            _accountUsers = accountUsers;
        }

        public async Task<UserResponse> GetCurrentAsync(CancellationToken cancellationToken)
        {
            var user = await _accountUsers.GetCurrentAsync(cancellationToken);
            return await _accountUsers.ToUserResponseAsync(user, cancellationToken);
        }
    }
}
