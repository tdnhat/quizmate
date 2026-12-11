using Microsoft.EntityFrameworkCore;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Curriculum.Queries.Curriculums
{
    internal sealed class CurriculumQueryService : ICurriculumQueryService
    {
        private readonly ICurriculumRepository curriculumRepo;

        public CurriculumQueryService(ICurriculumRepository curriculumRepo)
        {
            _curriculumRepo = curriculumRepo;
        }

        public Task<List<CurriculumResponse>> ListAsync(CancellationToken cancellationToken) =>
            _curriculumRepo.GetQuery(curriculum => curriculum.IsActive)
                .AsNoTracking()
                .OrderBy(curriculum => curriculum.DisplayOrder)
                .ThenBy(curriculum => curriculum.Id)
                .Select(CurriculumResponse.GetSelection())
                .ToListAsync(cancellationToken);

        public async Task<CurriculumResponse> GetByIdAsync(int id, CancellationToken cancellationToken) =>
            await _curriculumRepo.GetQuery(curriculum => curriculum.Id == id && curriculum.IsActive)
                    .AsNoTracking()
                    .Select(CurriculumResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Curriculum not found.");
    }
}
