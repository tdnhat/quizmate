using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Queries.Curriculums
{
    public record GetCurriculumsQuery(bool IncludeInactive = false) : IQuery<List<CurriculumResponse>>;

    internal sealed class GetCurriculumsQueryHandler
        : IQueryHandler<GetCurriculumsQuery, List<CurriculumResponse>>
    {
        private readonly ICurriculumQueryService _curriculumQueryService;

        public GetCurriculumsQueryHandler(ICurriculumQueryService curriculumQueryService)
        {
            _curriculumQueryService = curriculumQueryService;
        }

        public Task<List<CurriculumResponse>> HandleAsync(GetCurriculumsQuery query, CancellationToken cancellationToken) =>
            _curriculumQueryService.ListAsync(query.IncludeInactive, cancellationToken);
    }

    public record GetCurriculumByIdQuery(int Id, bool IncludeInactive = false) : IQuery<CurriculumResponse>;

    internal sealed class GetCurriculumByIdQueryHandler
        : IQueryHandler<GetCurriculumByIdQuery, CurriculumResponse>
    {
        private readonly ICurriculumQueryService _curriculumQueryService;

        public GetCurriculumByIdQueryHandler(ICurriculumQueryService curriculumQueryService)
        {
            _curriculumQueryService = curriculumQueryService;
        }

        public Task<CurriculumResponse> HandleAsync(GetCurriculumByIdQuery query, CancellationToken cancellationToken) =>
            _curriculumQueryService.GetByIdAsync(query.Id, query.IncludeInactive, cancellationToken);
    }
}
