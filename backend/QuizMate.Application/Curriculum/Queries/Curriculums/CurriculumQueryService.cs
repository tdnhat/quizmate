using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Curriculum.Queries.Curriculums
{
    internal sealed class CurriculumQueryService : ICurriculumQueryService
    {
        private readonly ICurrentUser _currentUser;
        private readonly ICurriculumRepository _curriculumRepo;

        public CurriculumQueryService(ICurriculumRepository curriculumRepo
            , ICurrentUser currentUser)
        {
            _currentUser = currentUser;
            _curriculumRepo = curriculumRepo;
        }

        public Task<List<CurriculumResponse>> ListAsync(bool includeInactive, CancellationToken cancellationToken) =>
            (includeInactive && _currentUser.IsAdmin ? _curriculumRepo.GetQuery() : _curriculumRepo.GetActiveQuery())
                .AsNoTracking()
                .OrderBy(curriculum => curriculum.DisplayOrder)
                .ThenBy(curriculum => curriculum.Id)
                .Select(CurriculumResponse.GetSelection())
                .ToListAsync(cancellationToken);

        public async Task<CurriculumResponse> GetByIdAsync(int id, bool includeInactive, CancellationToken cancellationToken) =>
            await (includeInactive && _currentUser.IsAdmin ? _curriculumRepo.GetQuery() : _curriculumRepo.GetActiveQuery())
                    .AsNoTracking()
                    .Where(curriculum => curriculum.Id == id)
                    .Select(CurriculumResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Curriculum not found.");
    }
}
