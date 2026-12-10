using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Curriculum.Queries.Grades
{
    public record GetGradesByCurriculumQuery(int CurriculumId, EducationStage? EducationStage = null) : IQuery<List<GradeResponse>>;

    internal sealed class GetGradesByCurriculumQueryHandler
        : IQueryHandler<GetGradesByCurriculumQuery, List<GradeResponse>>
    {
        private readonly IGradeQueryService _service;

        public GetGradesByCurriculumQueryHandler(IGradeQueryService service)
        {
            _service = service;
        }

        public Task<List<GradeResponse>> HandleAsync(GetGradesByCurriculumQuery query, CancellationToken cancellationToken) =>
            _service.ListByCurriculumAsync(query.CurriculumId, query.EducationStage, cancellationToken);
    }

    public record GetGradeByIdQuery(int Id) : IQuery<GradeResponse>;

    internal sealed class GetGradeByIdQueryHandler
        : IQueryHandler<GetGradeByIdQuery, GradeResponse>
    {
        private readonly IGradeQueryService _service;

        public GetGradeByIdQueryHandler(IGradeQueryService service)
        {
            _service = service;
        }

        public Task<GradeResponse> HandleAsync(GetGradeByIdQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.Id, cancellationToken);
    }
}
