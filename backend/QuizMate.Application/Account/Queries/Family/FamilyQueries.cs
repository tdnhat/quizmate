using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Queries.Family
{
    public record GetLinkedChildrenQuery : IQuery<List<LinkedChildResponse>>;

    internal sealed class GetLinkedChildrenQueryHandler
        : IQueryHandler<GetLinkedChildrenQuery, List<LinkedChildResponse>>
    {
        private readonly IFamilyQueryService _familyQueryService;

        public GetLinkedChildrenQueryHandler(IFamilyQueryService familyQueryService)
        {
            _familyQueryService = familyQueryService;
        }

        public Task<List<LinkedChildResponse>> HandleAsync(GetLinkedChildrenQuery query, CancellationToken cancellationToken) =>
            _familyQueryService.ListChildrenAsync(cancellationToken);
    }

    public record GetLinkedParentsQuery : IQuery<List<LinkedParentResponse>>;

    internal sealed class GetLinkedParentsQueryHandler
        : IQueryHandler<GetLinkedParentsQuery, List<LinkedParentResponse>>
    {
        private readonly IFamilyQueryService _familyQueryService;

        public GetLinkedParentsQueryHandler(IFamilyQueryService familyQueryService)
        {
            _familyQueryService = familyQueryService;
        }

        public Task<List<LinkedParentResponse>> HandleAsync(GetLinkedParentsQuery query, CancellationToken cancellationToken) =>
            _familyQueryService.ListParentsAsync(cancellationToken);
    }
}
