using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Curriculum.Commands.Grades
{
    internal sealed class GradeCommandService : IGradeCommandService
    {
        private readonly IGradeRepository _gradeRepo;
        private readonly ICurriculumRepository _curriculumRepo;
        private readonly ISubjectRepository _subjectRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly ICurriculumCache _curriculumCache;

        public GradeCommandService(IGradeRepository gradeRepo
            , ICurriculumRepository curriculumRepo
            , ISubjectRepository subjectRepo
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , ICurriculumCache curriculumCache)
        {
            _curriculumCache = curriculumCache;
            _gradeRepo = gradeRepo;
            _curriculumRepo = curriculumRepo;
            _subjectRepo = subjectRepo;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
        }

        public async Task<int> CreateAsync(CreateGradeRequest request, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            await EnsureCurriculumExistsAsync(request.CurriculumId, cancellationToken);

            var grade = Grade.Create(request.CurriculumId
                , request.EducationStage
                , request.Code
                , request.Name
                , request.DisplayOrder);

            await EnsureUniqueKeysAsync(grade, null, cancellationToken);
            _gradeRepo.Add(grade);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _curriculumCache.InvalidateAsync();
            return grade.Id;
        }

        public async Task<int> UpdateAsync(int id, UpdateGradeRequest request, CancellationToken cancellationToken)
        {
            var grade = await LoadForChangeAsync(id, cancellationToken);
            await EnsureCurriculumExistsAsync(request.CurriculumId, cancellationToken);

            grade.Update(request.CurriculumId
                , request.EducationStage
                , request.Code
                , request.Name
                , request.DisplayOrder);

            await EnsureUniqueKeysAsync(grade, grade.Id, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _curriculumCache.InvalidateAsync();
            return grade.Id;
        }

        public async Task<ToggleActiveCurriculumItemResponse> ToggleActiveAsync(int id, CancellationToken cancellationToken)
        {
            var grade = await LoadForChangeAsync(id, cancellationToken);
            grade.ToggleActive();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _curriculumCache.InvalidateAsync();
            return new ToggleActiveCurriculumItemResponse { Id = grade.Id, IsActive = grade.IsActive };
        }

        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            var grade = await LoadForChangeAsync(id, cancellationToken);
            if (await _subjectRepo.AnyAsync(subject => subject.GradeId == id, cancellationToken))
            {
                throw new ConflictException("Cannot delete a grade that has subjects.");
            }

            _gradeRepo.Remove(grade);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _curriculumCache.InvalidateAsync();
        }

        private async Task<Grade> LoadForChangeAsync(int id, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            return await _gradeRepo.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Grade not found.");
        }

        private async Task EnsureCurriculumExistsAsync(int curriculumId, CancellationToken cancellationToken)
        {
            if (!await _curriculumRepo.AnyAsync(curriculum => curriculum.Id == curriculumId, cancellationToken))
            {
                throw new NotFoundException("Curriculum not found.");
            }
        }

        private async Task EnsureUniqueKeysAsync(Grade grade, int? exceptGradeId, CancellationToken cancellationToken)
        {
            if (await _gradeRepo.CodeExistsAsync(grade.CurriculumId, grade.Code, exceptGradeId, cancellationToken))
            {
                throw new ConflictException($"A grade with code '{grade.Code}' already exists in this curriculum.");
            }

            if (await _gradeRepo.SlugExistsAsync(grade.CurriculumId, grade.Slug, exceptGradeId, cancellationToken))
            {
                throw new ConflictException($"A grade with slug '{grade.Slug}' already exists in this curriculum.");
            }
        }

        private void EnsureAdmin()
        {
            if (!_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can manage grades.");
            }
        }
    }
}
