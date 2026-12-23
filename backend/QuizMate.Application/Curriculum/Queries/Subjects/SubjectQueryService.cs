using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Common;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Curriculum.Queries.Subjects
{
    internal sealed class SubjectQueryService : ISubjectQueryService
    {
        private readonly IQuizRepository _quizzes;
        private readonly ISubjectRepository _subjectRepo;
        private readonly ICurriculumCache _curriculumCache;

        public SubjectQueryService(ISubjectRepository subjectRepo
            , ICurriculumCache curriculumCache, IQuizRepository quizzes)
        {
            _curriculumCache = curriculumCache;
            _subjectRepo = subjectRepo;
            _quizzes = quizzes;
        }

        public async Task<PagingResult<SubjectResponse>> ListAsync(ListSubjectsRequest request, CancellationToken cancellationToken)
        {
            var query = _subjectRepo.GetQuery().AsNoTracking();

            query = request.IsActive.HasValue
                ? query.Where(subject => subject.IsActive == request.IsActive.Value)
                : query.Where(subject => subject.IsActive);

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim();
                var (name, alternative) = SubjectSearch.Resolve(search);
                query = query.Where(subject => subject.Name.Contains(search)
                    || subject.Name == name || subject.Name.StartsWith(name + " - ")
                    || (alternative != null && (subject.Name == alternative
                        || subject.Name.StartsWith(alternative + " - ")))
                    || (subject.Description != null && subject.Description.Contains(search)));
            }

            if (request.CurriculumId.HasValue)
            {
                query = query.Where(subject => subject.Grade.CurriculumId == request.CurriculumId.Value);
            }

            if (!request.Discover && request.GradeId.HasValue)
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

            if (request.Discover)
            {
                if (!request.CurriculumId.HasValue)
                {
                    query = query.Where(subject => subject.Grade.Curriculum.Code == Domain.Constants.CurriculumDefaults.Code);
                }

                // Pick one group before counting and paging, so a short grade list stays grade-only.
                var candidates = query;
                var gradeId = request.GradeId;
                query = candidates.Where(subject =>
                    candidates.Any(candidate => candidate.GradeId == gradeId)
                        ? subject.GradeId == gradeId
                        : !candidates.Any(candidate => candidate.IsFeatured) || subject.IsFeatured);
            }

            Task<PagingResult<SubjectResponse>> LoadAsync() => query
                .OrderBy(subject => subject.DisplayOrder)
                .ThenBy(subject => subject.Id)
                .Select(SubjectResponse.GetSelection())
                .ToPagingResultAsync(request, cancellationToken);

            var key = $"subjects:v2:{request.CurriculumId}:{request.GradeId}:{request.EducationStage}:" +
                $"{request.IsFeatured}:{request.IsActive}:{request.Discover}:{request.PageSize}";
            var page = !string.IsNullOrWhiteSpace(request.Search) || request.Page != 1
                ? await LoadAsync()
                : await _curriculumCache.GetAsync(key, LoadAsync, cancellationToken);
            if (page.Items.Count == 0) return page;

            // Publications change independently of the cached curriculum.
            var ids = page.Items.Select(item => item.Id).ToArray();
            var counts = await _quizzes.GetQuery(q => q.IsPublic && q.Status == QuizStatus.Published &&
                    q.PublishedId != null && ids.Contains(q.PublishedCopy!.SubjectId) &&
                    q.PublishedCopy!.Subject.Grade.Curriculum.Code == Domain.Constants.CurriculumDefaults.Code)
                .GroupBy(q => q.PublishedCopy!.SubjectId)
                .Select(group => new { Id = group.Key, Count = group.Count() })
                .ToDictionaryAsync(row => row.Id, row => row.Count, cancellationToken);
            return page with
            {
                Items = page.Items.Select(item => item.WithPublicQuizCount(counts.GetValueOrDefault(item.Id))).ToList()
            };
        }

        public Task<List<SubjectResponse>> ListByGradeAsync(int gradeId, CancellationToken cancellationToken) =>
            _curriculumCache.GetAsync($"grade-subjects:{gradeId}", () =>
                _subjectRepo.GetActiveByGradeQuery(gradeId)
                    .AsNoTracking()
                    .OrderBy(subject => subject.DisplayOrder)
                    .ThenBy(subject => subject.Id)
                    .Select(SubjectResponse.GetSelection())
                    .ToListAsync(cancellationToken), cancellationToken);

        public async Task<SubjectResponse> GetByIdAsync(int id, CancellationToken cancellationToken) =>
            await _subjectRepo.GetActiveQuery()
                    .AsNoTracking()
                    .Where(subject => subject.Id == id)
                    .Select(SubjectResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Subject not found.");

        public async Task<SubjectResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken) =>
            await _subjectRepo.GetActiveQuery()
                    .AsNoTracking()
                    .Where(subject => subject.Slug == slug)
                    .Select(SubjectResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Subject not found.");
    }
}
