using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Queries.Profile
{
    public record GetCurrentUserQuery : IQuery<UserResponse>;

    internal sealed class GetCurrentUserQueryHandler
        : IQueryHandler<GetCurrentUserQuery, UserResponse>
    {
        private readonly IProfileQueryService _profileQueryService;

        public GetCurrentUserQueryHandler(IProfileQueryService profileQueryService)
        {
            _profileQueryService = profileQueryService;
        }

        public Task<UserResponse> HandleAsync(GetCurrentUserQuery query, CancellationToken cancellationToken) =>
            _profileQueryService.GetCurrentAsync(cancellationToken);
    }
}
