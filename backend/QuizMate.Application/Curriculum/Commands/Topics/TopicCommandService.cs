using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Curriculum.Commands.Topics
{
    internal sealed class TopicCommandService : ITopicCommandService
    {
        private readonly ITopicRepository _topicRepository;
        private readonly ISubjectRepository _subjectRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;

        public TopicCommandService(ITopicRepository topicRepository
            , ISubjectRepository subjectRepository
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser)
        {
            _topicRepository = topicRepository;
            _subjectRepository = subjectRepository;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
        }

        public async Task<int> CreateOfficialAsync(CreateTopicRequest request, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            await EnsureSubjectExistsAsync(request.SubjectId, cancellationToken);

            var topic = Topic.CreateOfficial(request.SubjectId
                , request.Name
                , request.Description
                , request.ParentTopicId
                , request.DisplayOrder);

            await ValidateParentAsync(topic, request.ParentTopicId, cancellationToken);
            await EnsureOfficialSlugIsFreeAsync(topic.SubjectId, topic.Slug, null, cancellationToken);

            _topicRepository.Add(topic);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return topic.Id;
        }

        public async Task<int> UpdateOfficialAsync(int id, UpdateTopicRequest request, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            var topic = await _topicRepository.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Topic not found.");

            if (!topic.IsOfficial)
            {
                throw new BadRequestException("Use the custom topic endpoint to edit a custom topic.");
            }

            await EnsureSubjectExistsAsync(request.SubjectId, cancellationToken);
            await EnsureChildrenStayInSubjectAsync(topic, request.SubjectId, cancellationToken);
            topic.Update(request.SubjectId
                , request.Name
                , request.Description
                , request.ParentTopicId
                , request.DisplayOrder);

            await ValidateParentAsync(topic, request.ParentTopicId, cancellationToken);
            await EnsureOfficialSlugIsFreeAsync(topic.SubjectId, topic.Slug, topic.Id, cancellationToken);

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return topic.Id;
        }

        public async Task DeleteOfficialAsync(int id, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            var topic = await _topicRepository.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Topic not found.");

            if (!topic.IsOfficial)
            {
                throw new BadRequestException("Use the custom topic endpoint to delete a custom topic.");
            }

            await EnsureNoChildrenAsync(id, cancellationToken);
            _topicRepository.Remove(topic);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        public async Task<int> CreateCustomAsync(CreateTopicRequest request, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            await EnsureSubjectExistsAsync(request.SubjectId, cancellationToken);

            var ownerId = _currentUser.Id;
            var topic = Topic.CreateCustom(ownerId
                , request.SubjectId
                , request.Name
                , request.Description
                , request.ParentTopicId
                , request.DisplayOrder);

            await ValidateParentAsync(topic, request.ParentTopicId, cancellationToken);
            await EnsureCustomSlugIsFreeAsync(ownerId, topic.SubjectId, topic.Slug, null, cancellationToken);

            _topicRepository.Add(topic);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return topic.Id;
        }

        public async Task<int> UpdateCustomAsync(int id, UpdateTopicRequest request, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var topic = await LoadCustomForChangeAsync(id, cancellationToken);

            await EnsureSubjectExistsAsync(request.SubjectId, cancellationToken);
            await EnsureChildrenStayInSubjectAsync(topic, request.SubjectId, cancellationToken);
            topic.Update(request.SubjectId
                , request.Name
                , request.Description
                , request.ParentTopicId
                , request.DisplayOrder);

            await ValidateParentAsync(topic, request.ParentTopicId, cancellationToken);
            await EnsureCustomSlugIsFreeAsync(topic.OwnerId!.Value, topic.SubjectId, topic.Slug, topic.Id, cancellationToken);

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return topic.Id;
        }

        public async Task DeleteCustomAsync(int id, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var topic = await LoadCustomForChangeAsync(id, cancellationToken);

            await EnsureNoChildrenAsync(id, cancellationToken);
            _topicRepository.Remove(topic);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        public async Task<ToggleActiveCurriculumItemResponse> ToggleActiveAsync(int id, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            var topic = await _topicRepository.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Topic not found.");

            topic.ToggleActive();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return new ToggleActiveCurriculumItemResponse { Id = topic.Id, IsActive = topic.IsActive };
        }

        private async Task<Topic> LoadCustomForChangeAsync(int id, CancellationToken cancellationToken)
        {
            var topic = await _topicRepository.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Topic not found.");

            if (topic.IsOfficial || (!_currentUser.IsAdmin && !topic.IsOwnedBy(_currentUser.Id)))
            {
                throw new NotFoundException("Topic not found.");
            }

            return topic;
        }

        private async Task EnsureSubjectExistsAsync(int subjectId, CancellationToken cancellationToken)
        {
            if (!await _subjectRepository.AnyAsync(subject => subject.Id == subjectId, cancellationToken))
            {
                throw new NotFoundException("Subject not found.");
            }
        }

        private async Task ValidateParentAsync(Topic topic, int? parentTopicId, CancellationToken cancellationToken)
        {
            if (!parentTopicId.HasValue)
            {
                return;
            }

            var parent = await _topicRepository.FindByIdAsync(parentTopicId.Value, cancellationToken)
                ?? throw new NotFoundException("Parent topic not found.");
            topic.EnsureValidParent(parent);
            await EnsureNotOwnAncestorAsync(topic, parent, cancellationToken);
        }

        /// <summary>A new topic has no descendants; an existing one must not be nested under one of its own descendants.</summary>
        private async Task EnsureNotOwnAncestorAsync(Topic topic, Topic parent, CancellationToken cancellationToken)
        {
            if (topic.Id == 0)
            {
                return;
            }

            // The visited set also stops the walk if the stored tree already holds a loop.
            var visited = new HashSet<int> { parent.Id };
            var ancestorId = parent.ParentTopicId;
            while (ancestorId.HasValue && visited.Add(ancestorId.Value))
            {
                if (ancestorId.Value == topic.Id)
                {
                    throw new BadRequestException("A topic cannot be nested under one of its own subtopics.");
                }

                var currentId = ancestorId.Value;
                ancestorId = await _topicRepository.GetQuery(candidate => candidate.Id == currentId)
                    .Select(candidate => candidate.ParentTopicId)
                    .FirstOrDefaultAsync(cancellationToken);
            }
        }

        /// <summary>Child topics must share their parent's subject, so a topic with children cannot move to another subject.</summary>
        private async Task EnsureChildrenStayInSubjectAsync(Topic topic, int newSubjectId, CancellationToken cancellationToken)
        {
            if (newSubjectId != topic.SubjectId
                && await _topicRepository.AnyAsync(child => child.ParentTopicId == topic.Id, cancellationToken))
            {
                throw new BadRequestException("A topic with subtopics cannot move to another subject. Move or delete its subtopics first.");
            }
        }

        private async Task EnsureNoChildrenAsync(int topicId, CancellationToken cancellationToken)
        {
            if (await _topicRepository.AnyAsync(child => child.ParentTopicId == topicId, cancellationToken))
            {
                throw new ConflictException("Cannot delete a topic that has child topics.");
            }
        }

        private async Task EnsureOfficialSlugIsFreeAsync(int subjectId, string slug, int? exceptTopicId, CancellationToken cancellationToken)
        {
            if (await _topicRepository.OfficialSlugExistsAsync(subjectId, slug, exceptTopicId, cancellationToken))
            {
                throw new ConflictException($"An official topic with slug '{slug}' already exists in this subject.");
            }
        }

        private async Task EnsureCustomSlugIsFreeAsync(int ownerId, int subjectId, string slug, int? exceptTopicId, CancellationToken cancellationToken)
        {
            if (await _topicRepository.CustomSlugExistsAsync(ownerId, subjectId, slug, exceptTopicId, cancellationToken))
            {
                throw new ConflictException($"You already have a custom topic with slug '{slug}' in this subject.");
            }
        }

        private void EnsureAdmin()
        {
            if (!_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can manage official topics.");
            }
        }

        private void EnsureTeacherOrAdmin()
        {
            if (!_currentUser.IsAuthenticated)
            {
                throw new UnauthorizedException("Authentication is required.");
            }

            if (!_currentUser.IsAdmin && !_currentUser.IsInRole(RoleNames.Teacher))
            {
                throw new ForbiddenException("Only teachers or administrators can manage custom topics.");
            }
        }
    }
}
