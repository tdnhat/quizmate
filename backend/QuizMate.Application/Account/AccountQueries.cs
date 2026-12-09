using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Account;

namespace QuizMate.Application.Account
{
    /// <summary>The current user's profile with a fresh token.</summary>
    public record GetCurrentUserQuery : IQuery<UserDto>;

    internal sealed class GetCurrentUserHandler : IQueryHandler<GetCurrentUserQuery, UserDto>
    {
        private readonly IAccountService _service;

        public GetCurrentUserHandler(IAccountService service)
        {
            _service = service;
        }

        public Task<UserDto> HandleAsync(GetCurrentUserQuery query, CancellationToken cancellationToken) =>
            _service.GetCurrentAsync(cancellationToken);
    }
}
