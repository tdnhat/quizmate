using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Account;

namespace QuizMate.Application.Account
{
    /// <summary>The current user's profile with a fresh token.</summary>
    public record GetCurrentUserQuery : IQuery<UserResponse>;

    internal sealed class GetCurrentUserHandler : IQueryHandler<GetCurrentUserQuery, UserResponse>
    {
        private readonly IAccountService _service;

        public GetCurrentUserHandler(IAccountService service)
        {
            _service = service;
        }

        public Task<UserResponse> HandleAsync(GetCurrentUserQuery query, CancellationToken cancellationToken) =>
            _service.GetCurrentAsync(cancellationToken);
    }
}
