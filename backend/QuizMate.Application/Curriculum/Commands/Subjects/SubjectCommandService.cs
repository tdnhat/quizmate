using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Curriculum.Commands.Subjects
{
    internal sealed class SubjectCommandService : ISubjectCommandService
    {
        private readonly ISubjectRepository _subjectRepo;
        private readonly IGradeRepository _gradeRepo;
        private readonly ITopicRepository _topicRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly ICurriculumCache _curriculumCache;

        public SubjectCommandService(ISubjectRepository subjectRepo
            , IGradeRepository gradeRepo
            , ITopicRepository topicRepo
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , ICurriculumCache curriculumCache)
        {
            _curriculumCache = curriculumCache;
            _subjectRepo = subjectRepo;
            _gradeRepo = gradeRepo;
            _topicRepo = topicRepo;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
        }

        public async Task<int> CreateAsync(CreateSubjectRequest request, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            await EnsureGradeExistsAsync(request.GradeId, cancellationToken);

            var subject = Subject.Create(request.GradeId
                , request.Name
                , request.Description
                , request.Icon
                , request.ColorPreset
                , request.DisplayOrder);

            await EnsureSlugIsFreeAsync(subject, null, cancellationToken);
            _subjectRepo.Add(subject);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _curriculumCache.InvalidateAsync();
            return subject.Id;
        }

        public async Task<int> UpdateAsync(int id, UpdateSubjectRequest request, CancellationToken cancellationToken)
        {
            var subject = await LoadForChangeAsync(id, cancellationToken);
            await EnsureGradeExistsAsync(request.GradeId, cancellationToken);

            subject.Update(request.GradeId
                , request.Name
                , request.Description
                , request.Icon
                , request.ColorPreset
                , request.DisplayOrder);

            await EnsureSlugIsFreeAsync(subject, subject.Id, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _curriculumCache.InvalidateAsync();
            return subject.Id;
        }

        public async Task<int> ToggleFeaturedAsync(int id, CancellationToken cancellationToken)
        {
            var subject = await LoadForChangeAsync(id, cancellationToken);
            subject.ToggleFeatured();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _curriculumCache.InvalidateAsync();
            return subject.Id;
        }

        public async Task<ToggleActiveCurriculumItemResponse> ToggleActiveAsync(int id, CancellationToken cancellationToken)
        {
            var subject = await LoadForChangeAsync(id, cancellationToken);
            subject.ToggleActive();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _curriculumCache.InvalidateAsync();
            return new ToggleActiveCurriculumItemResponse { Id = subject.Id, IsActive = subject.IsActive };
        }

        public async Task ReorderAsync(ReorderSubjectsRequest request, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            if (request.Items.Count == 0)
            {
                return;
            }

            var subjectIds = request.Items.Select(entry => entry.SubjectId).Distinct().ToList();
            var subjects = await _subjectRepo.GetListAsync(subject => subjectIds.Contains(subject.Id), cancellationToken);
            if (subjects.Count != subjectIds.Count)
            {
                throw new NotFoundException("Subject not found.");
            }

            var byId = subjects.ToDictionary(subject => subject.Id);
            foreach (var entry in request.Items)
            {
                byId[entry.SubjectId].UpdateDisplayOrder(entry.DisplayOrder);
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _curriculumCache.InvalidateAsync();
        }

        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            var subject = await LoadForChangeAsync(id, cancellationToken);
            var topicCount = await _topicRepo.CountBySubjectAsync(id, cancellationToken);
            if (topicCount > 0)
            {
                throw new SubjectHasTopicsException(topicCount);
            }

            _subjectRepo.Remove(subject);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _curriculumCache.InvalidateAsync();
        }

        private async Task<Subject> LoadForChangeAsync(int id, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            return await _subjectRepo.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Subject not found.");
        }

        private async Task EnsureGradeExistsAsync(int gradeId, CancellationToken cancellationToken)
        {
            if (!await _gradeRepo.AnyAsync(grade => grade.Id == gradeId, cancellationToken))
            {
                throw new NotFoundException("Grade not found.");
            }
        }

        private async Task EnsureSlugIsFreeAsync(Subject subject, int? exceptSubjectId, CancellationToken cancellationToken)
        {
            if (await _subjectRepo.SlugExistsAsync(subject.GradeId, subject.Slug, exceptSubjectId, cancellationToken))
            {
                throw new ConflictException($"A subject with slug '{subject.Slug}' already exists in this grade.");
            }
        }

        private void EnsureAdmin()
        {
            if (!_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can manage subjects.");
            }
        }
    }
}
