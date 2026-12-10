using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Queries.Family
{
    public record GetLinkedChildrenQuery : IQuery<List<LinkedChildResponse>>;

    internal sealed class GetLinkedChildrenQueryHandler
        : IQueryHandler<GetLinkedChildrenQuery, List<LinkedChildResponse>>
    {
        private readonly IFamilyQueryService _service;

        public GetLinkedChildrenQueryHandler(IFamilyQueryService service)
        {
            _service = service;
        }

        public Task<List<LinkedChildResponse>> HandleAsync(GetLinkedChildrenQuery query, CancellationToken cancellationToken) =>
            _service.ListChildrenAsync(cancellationToken);
    }

    public record GetLinkedParentsQuery : IQuery<List<LinkedParentResponse>>;

    internal sealed class GetLinkedParentsQueryHandler
        : IQueryHandler<GetLinkedParentsQuery, List<LinkedParentResponse>>
    {
        private readonly IFamilyQueryService _service;

        public GetLinkedParentsQueryHandler(IFamilyQueryService service)
        {
            _service = service;
        }

        public Task<List<LinkedParentResponse>> HandleAsync(GetLinkedParentsQuery query, CancellationToken cancellationToken) =>
            _service.ListParentsAsync(cancellationToken);
    }
}
