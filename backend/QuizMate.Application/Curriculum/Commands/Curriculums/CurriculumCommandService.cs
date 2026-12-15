using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Curriculum.Commands.Curriculums
{
    internal sealed class CurriculumCommandService : ICurriculumCommandService
    {
        private readonly ICurriculumRepository _curriculumRepo;
        private readonly IGradeRepository _gradeRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly ICurriculumCache _curriculumCache;

        public CurriculumCommandService(ICurriculumRepository curriculumRepo
            , IGradeRepository gradeRepo
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , ICurriculumCache curriculumCache)
        {
            _curriculumCache = curriculumCache;
            _curriculumRepo = curriculumRepo;
            _gradeRepo = gradeRepo;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
        }

        public async Task<int> CreateAsync(CreateCurriculumRequest request, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            var curriculum = Domain.Curriculum.Entities.Curriculum.Create(request.Code
                , request.Name
                , request.CountryCode
                , request.Description
                , request.DisplayOrder);

            await EnsureCodeIsFreeAsync(curriculum.Code, null, cancellationToken);
            _curriculumRepo.Add(curriculum);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _curriculumCache.InvalidateAsync();
            return curriculum.Id;
        }

        public async Task<int> UpdateAsync(int id, UpdateCurriculumRequest request, CancellationToken cancellationToken)
        {
            var curriculum = await LoadForChangeAsync(id, cancellationToken);
            curriculum.Update(request.Code
                , request.Name
                , request.CountryCode
                , request.Description
                , request.DisplayOrder);

            await EnsureCodeIsFreeAsync(curriculum.Code, curriculum.Id, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _curriculumCache.InvalidateAsync();
            return curriculum.Id;
        }

        public async Task<ToggleActiveCurriculumItemResponse> ToggleActiveAsync(int id, CancellationToken cancellationToken)
        {
            var curriculum = await LoadForChangeAsync(id, cancellationToken);
            curriculum.ToggleActive();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _curriculumCache.InvalidateAsync();
            return new ToggleActiveCurriculumItemResponse { Id = curriculum.Id, IsActive = curriculum.IsActive };
        }

        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            var curriculum = await LoadForChangeAsync(id, cancellationToken);
            if (await _gradeRepo.AnyAsync(grade => grade.CurriculumId == id, cancellationToken))
            {
                throw new ConflictException("Cannot delete a curriculum that has grades.");
            }

            _curriculumRepo.Remove(curriculum);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _curriculumCache.InvalidateAsync();
        }

        private async Task<Domain.Curriculum.Entities.Curriculum> LoadForChangeAsync(int id, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            return await _curriculumRepo.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Curriculum not found.");
        }

        private async Task EnsureCodeIsFreeAsync(string code, int? exceptCurriculumId, CancellationToken cancellationToken)
        {
            if (await _curriculumRepo.CodeExistsAsync(code, exceptCurriculumId, cancellationToken))
            {
                throw new ConflictException($"A curriculum with code '{code}' already exists.");
            }
        }

        private void EnsureAdmin()
        {
            if (!_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can manage curriculums.");
            }
        }
    }
}
