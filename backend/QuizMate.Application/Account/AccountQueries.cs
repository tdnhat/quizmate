using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Account;

namespace QuizMate.Application.Account
{
    /// <summary>The current user's profile with a fresh token.</summary>
    public record GetCurrentUserQuery : IQuery<UserDto>;

    internal sealed class GetCurrentUserHandler(AccountService service) : IQueryHandler<GetCurrentUserQuery, UserDto>
    {
        public Task<UserDto> HandleAsync(GetCurrentUserQuery query, CancellationToken cancellationToken) =>
            service.GetCurrentAsync();
    }
}
