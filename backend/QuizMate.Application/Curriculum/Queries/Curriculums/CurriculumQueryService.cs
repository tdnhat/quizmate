using Microsoft.EntityFrameworkCore;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Curriculum.Queries.Curriculums
{
    internal sealed class CurriculumQueryService : ICurriculumQueryService
    {
        private readonly ICurriculumRepository _curriculumRepo;

        public CurriculumQueryService(ICurriculumRepository curriculumRepo)
        {
            _curriculumRepo = curriculumRepo;
        }

        public Task<List<CurriculumResponse>> ListAsync(CancellationToken cancellationToken) =>
            _curriculumRepo.GetActiveQuery()
                .AsNoTracking()
                .OrderBy(curriculum => curriculum.DisplayOrder)
                .ThenBy(curriculum => curriculum.Id)
                .Select(CurriculumResponse.GetSelection())
                .ToListAsync(cancellationToken);

        public async Task<CurriculumResponse> GetByIdAsync(int id, CancellationToken cancellationToken) =>
            await _curriculumRepo.GetActiveQuery()
                    .AsNoTracking()
                    .Where(curriculum => curriculum.Id == id)
                    .Select(CurriculumResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Curriculum not found.");
    }
}
