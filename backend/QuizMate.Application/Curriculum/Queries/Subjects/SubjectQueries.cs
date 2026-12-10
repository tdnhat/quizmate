using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Queries.Subjects
{
    public record GetSubjectsQuery(ListSubjectsRequest Request) : IQuery<PagingResult<SubjectResponse>>;

    internal sealed class GetSubjectsQueryHandler
        : IQueryHandler<GetSubjectsQuery, PagingResult<SubjectResponse>>
    {
        private readonly ISubjectQueryService _service;

        public GetSubjectsQueryHandler(ISubjectQueryService service)
        {
            _service = service;
        }

        public Task<PagingResult<SubjectResponse>> HandleAsync(GetSubjectsQuery query, CancellationToken cancellationToken) =>
            _service.ListAsync(query.Request, cancellationToken);
    }

    public record GetSubjectsByGradeQuery(int GradeId) : IQuery<List<SubjectResponse>>;

    internal sealed class GetSubjectsByGradeQueryHandler
        : IQueryHandler<GetSubjectsByGradeQuery, List<SubjectResponse>>
    {
        private readonly ISubjectQueryService _service;

        public GetSubjectsByGradeQueryHandler(ISubjectQueryService service)
        {
            _service = service;
        }

        public Task<List<SubjectResponse>> HandleAsync(GetSubjectsByGradeQuery query, CancellationToken cancellationToken) =>
            _service.ListByGradeAsync(query.GradeId, cancellationToken);
    }

    public record GetSubjectByIdQuery(int Id) : IQuery<SubjectResponse>;

    internal sealed class GetSubjectByIdQueryHandler
        : IQueryHandler<GetSubjectByIdQuery, SubjectResponse>
    {
        private readonly ISubjectQueryService _service;

        public GetSubjectByIdQueryHandler(ISubjectQueryService service)
        {
            _service = service;
        }

        public Task<SubjectResponse> HandleAsync(GetSubjectByIdQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.Id, cancellationToken);
    }

    public record GetSubjectBySlugQuery(string Slug) : IQuery<SubjectResponse>;

    internal sealed class GetSubjectBySlugQueryHandler
        : IQueryHandler<GetSubjectBySlugQuery, SubjectResponse>
    {
        private readonly ISubjectQueryService _service;

        public GetSubjectBySlugQueryHandler(ISubjectQueryService service)
        {
            _service = service;
        }

        public Task<SubjectResponse> HandleAsync(GetSubjectBySlugQuery query, CancellationToken cancellationToken) =>
            _service.GetBySlugAsync(query.Slug, cancellationToken);
    }
}
