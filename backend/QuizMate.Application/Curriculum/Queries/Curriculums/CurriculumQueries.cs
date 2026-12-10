using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Queries.Curriculums
{
    public record GetCurriculumsQuery() : IQuery<List<CurriculumResponse>>;

    internal sealed class GetCurriculumsQueryHandler
        : IQueryHandler<GetCurriculumsQuery, List<CurriculumResponse>>
    {
        private readonly ICurriculumQueryService _service;

        public GetCurriculumsQueryHandler(ICurriculumQueryService service)
        {
            _service = service;
        }

        public Task<List<CurriculumResponse>> HandleAsync(GetCurriculumsQuery query, CancellationToken cancellationToken) =>
            _service.ListAsync(cancellationToken);
    }

    public record GetCurriculumByIdQuery(int Id) : IQuery<CurriculumResponse>;

    internal sealed class GetCurriculumByIdQueryHandler
        : IQueryHandler<GetCurriculumByIdQuery, CurriculumResponse>
    {
        private readonly ICurriculumQueryService _service;

        public GetCurriculumByIdQueryHandler(ICurriculumQueryService service)
        {
            _service = service;
        }

        public Task<CurriculumResponse> HandleAsync(GetCurriculumByIdQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.Id, cancellationToken);
    }
}
