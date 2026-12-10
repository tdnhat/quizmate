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
        private readonly ISubjectRepository _subjectRepository;
        private readonly IGradeRepository _gradeRepository;
        private readonly ITopicRepository _topicRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;

        public SubjectCommandService(ISubjectRepository subjectRepository
            , IGradeRepository gradeRepository
            , ITopicRepository topicRepository
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser)
        {
            _subjectRepository = subjectRepository;
            _gradeRepository = gradeRepository;
            _topicRepository = topicRepository;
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
            _subjectRepository.Add(subject);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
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
            return subject.Id;
        }

        public async Task<int> ToggleFeaturedAsync(int id, CancellationToken cancellationToken)
        {
            var subject = await LoadForChangeAsync(id, cancellationToken);
            subject.ToggleFeatured();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return subject.Id;
        }

        public async Task<ToggleActiveCurriculumItemResponse> ToggleActiveAsync(int id, CancellationToken cancellationToken)
        {
            var subject = await LoadForChangeAsync(id, cancellationToken);
            subject.ToggleActive();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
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
            var subjects = await _subjectRepository.GetListAsync(subject => subjectIds.Contains(subject.Id), cancellationToken);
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
        }

        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            var subject = await LoadForChangeAsync(id, cancellationToken);
            if (await _topicRepository.AnyAsync(topic => topic.SubjectId == id, cancellationToken))
            {
                throw new ConflictException("Cannot delete a subject that has topics.");
            }

            _subjectRepository.Remove(subject);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private async Task<Subject> LoadForChangeAsync(int id, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            return await _subjectRepository.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Subject not found.");
        }

        private async Task EnsureGradeExistsAsync(int gradeId, CancellationToken cancellationToken)
        {
            if (!await _gradeRepository.AnyAsync(grade => grade.Id == gradeId, cancellationToken))
            {
                throw new NotFoundException("Grade not found.");
            }
        }

        private async Task EnsureSlugIsFreeAsync(Subject subject, int? exceptSubjectId, CancellationToken cancellationToken)
        {
            if (await _subjectRepository.SlugExistsAsync(subject.GradeId, subject.Slug, exceptSubjectId, cancellationToken))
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
