using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Queries.Subjects
{
    internal interface ISubjectQueryService : IFeatureService
    {
        Task<PagingResult<SubjectResponse>> ListAsync(ListSubjectsRequest request, CancellationToken cancellationToken);

        Task<List<SubjectResponse>> ListByGradeAsync(int gradeId, CancellationToken cancellationToken);

        Task<SubjectResponse> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<SubjectResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken);
    }
}
