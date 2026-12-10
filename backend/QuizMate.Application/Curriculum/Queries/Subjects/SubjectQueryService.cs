using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Common;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Curriculum.Queries.Subjects
{
    internal sealed class SubjectQueryService : ISubjectQueryService
    {
        private readonly ISubjectRepository _subjectRepository;

        public SubjectQueryService(ISubjectRepository subjectRepository)
        {
            _subjectRepository = subjectRepository;
        }

        public Task<PagingResult<SubjectResponse>> ListAsync(ListSubjectsRequest request, CancellationToken cancellationToken)
        {
            var query = _subjectRepository.GetQuery().AsNoTracking();

            query = request.IsActive.HasValue
                ? query.Where(subject => subject.IsActive == request.IsActive.Value)
                : query.Where(subject => subject.IsActive);

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim();
                query = query.Where(subject => subject.Name.Contains(search)
                    || (subject.Description != null && subject.Description.Contains(search)));
            }

            if (request.CurriculumId.HasValue)
            {
                query = query.Where(subject => subject.Grade.CurriculumId == request.CurriculumId.Value);
            }

            if (request.GradeId.HasValue)
            {
                query = query.Where(subject => subject.GradeId == request.GradeId.Value);
            }

            if (request.EducationStage.HasValue)
            {
                query = query.Where(subject => subject.Grade.EducationStage == request.EducationStage.Value);
            }

            if (request.IsFeatured.HasValue)
            {
                query = query.Where(subject => subject.IsFeatured == request.IsFeatured.Value);
            }

            return query
                .OrderBy(subject => subject.DisplayOrder)
                .ThenBy(subject => subject.Id)
                .Select(SubjectResponse.GetSelection())
                .ToPagingResultAsync(request, cancellationToken);
        }

        public Task<List<SubjectResponse>> ListByGradeAsync(int gradeId, CancellationToken cancellationToken) =>
            _subjectRepository.GetQuery(subject => subject.IsActive && subject.GradeId == gradeId)
                .AsNoTracking()
                .OrderBy(subject => subject.DisplayOrder)
                .ThenBy(subject => subject.Id)
                .Select(SubjectResponse.GetSelection())
                .ToListAsync(cancellationToken);

        public async Task<SubjectResponse> GetByIdAsync(int id, CancellationToken cancellationToken) =>
            await _subjectRepository.GetQuery(subject => subject.Id == id && subject.IsActive)
                    .AsNoTracking()
                    .Select(SubjectResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Subject not found.");

        public async Task<SubjectResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken) =>
            await _subjectRepository.GetQuery(subject => subject.Slug == slug && subject.IsActive)
                    .AsNoTracking()
                    .Select(SubjectResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Subject not found.");
    }
}
