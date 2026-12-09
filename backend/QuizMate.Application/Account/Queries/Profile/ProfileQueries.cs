using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Queries.Profile
{
    /// <summary>The current user's profile with a fresh token.</summary>
    public record GetCurrentUserQuery : IQuery<UserResponse>;

    internal sealed class GetCurrentUserQueryHandler
        : IQueryHandler<GetCurrentUserQuery, UserResponse>
    {
        private readonly IProfileQueryService _service;

        public GetCurrentUserQueryHandler(IProfileQueryService service)
        {
            _service = service;
        }

        public Task<UserResponse> HandleAsync(GetCurrentUserQuery query, CancellationToken cancellationToken) =>
            _service.GetCurrentAsync(cancellationToken);
    }
}
