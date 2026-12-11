using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Curriculum.Queries.Grades
{
    public record GetGradesByCurriculumQuery(int CurriculumId, EducationStage? EducationStage = null) : IQuery<List<GradeResponse>>;

    internal sealed class GetGradesByCurriculumQueryHandler
        : IQueryHandler<GetGradesByCurriculumQuery, List<GradeResponse>>
    {
        private readonly IGradeQueryService _gradeQueryService;

        public GetGradesByCurriculumQueryHandler(IGradeQueryService gradeQueryService)
        {
            _gradeQueryService = gradeQueryService;
        }

        public Task<List<GradeResponse>> HandleAsync(GetGradesByCurriculumQuery query, CancellationToken cancellationToken) =>
            _gradeQueryService.ListByCurriculumAsync(query.CurriculumId, query.EducationStage, cancellationToken);
    }

    public record GetGradeByIdQuery(int Id) : IQuery<GradeResponse>;

    internal sealed class GetGradeByIdQueryHandler
        : IQueryHandler<GetGradeByIdQuery, GradeResponse>
    {
        private readonly IGradeQueryService _gradeQueryService;

        public GetGradeByIdQueryHandler(IGradeQueryService gradeQueryService)
        {
            _gradeQueryService = gradeQueryService;
        }

        public Task<GradeResponse> HandleAsync(GetGradeByIdQuery query, CancellationToken cancellationToken) =>
            _gradeQueryService.GetByIdAsync(query.Id, cancellationToken);
    }
}
