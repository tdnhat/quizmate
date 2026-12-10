using Microsoft.EntityFrameworkCore;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Curriculum.Queries.Curriculums
{
    internal sealed class CurriculumQueryService : ICurriculumQueryService
    {
        private readonly ICurriculumRepository _curriculumRepository;

        public CurriculumQueryService(ICurriculumRepository curriculumRepository)
        {
            _curriculumRepository = curriculumRepository;
        }

        public Task<List<CurriculumResponse>> ListAsync(CancellationToken cancellationToken) =>
            _curriculumRepository.GetQuery(curriculum => curriculum.IsActive)
                .AsNoTracking()
                .OrderBy(curriculum => curriculum.DisplayOrder)
                .ThenBy(curriculum => curriculum.Id)
                .Select(CurriculumResponse.GetSelection())
                .ToListAsync(cancellationToken);

        public async Task<CurriculumResponse> GetByIdAsync(int id, CancellationToken cancellationToken) =>
            await _curriculumRepository.GetQuery(curriculum => curriculum.Id == id && curriculum.IsActive)
                    .AsNoTracking()
                    .Select(CurriculumResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Curriculum not found.");
    }
}
