using QuizMate.Application.Abstractions;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.QuestionBank.Commands.QuestionBank
{
    internal sealed class QuestionBankValidator : IQuestionBankValidator
    {
        private readonly ISubjectRepository _subjectRepo;
        private readonly ITopicRepository _topicRepo;
        private readonly ICurrentUser _currentUser;

        public QuestionBankValidator(ISubjectRepository subjectRepo
            , ITopicRepository topicRepo
            , ICurrentUser currentUser)
        {
            _subjectRepo = subjectRepo;
            _topicRepo = topicRepo;
            _currentUser = currentUser;
        }

        public async Task EnsureSubjectIsActiveAsync(int subjectId, CancellationToken cancellationToken)
        {
            var subject = await _subjectRepo.FindByIdAsync(subjectId, cancellationToken)
                ?? throw new NotFoundException("Subject not found.");
            if (!subject.IsActive)
            {
                throw new BadRequestException("Selected subject is inactive.");
            }
        }

        public async Task EnsureTopicValidAsync(int subjectId
            , int? topicId
            , int ownerId
            , CancellationToken cancellationToken)
        {
            if (!topicId.HasValue)
            {
                return;
            }

            var topic = await _topicRepo.FindByIdAsync(topicId.Value, cancellationToken)
                ?? throw new NotFoundException("Topic not found.");

            if (!topic.IsActive)
            {
                throw new BadRequestException("Selected topic is inactive.");
            }

            if (topic.SubjectId != subjectId)
            {
                throw new BadRequestException("Topic does not belong to the selected subject.");
            }

            if (!topic.IsOfficial && !_currentUser.IsAdmin && topic.OwnerId != ownerId)
            {
                throw new ForbiddenException("You cannot use another teacher's custom topic.");
            }
        }

        public void EnsureTeacherOrAdmin()
        {
            if (!_currentUser.IsAuthenticated)
            {
                throw new UnauthorizedException("Authentication is required.");
            }

            if (!_currentUser.IsAdmin && !_currentUser.IsInRole(RoleNames.Teacher))
            {
                throw new ForbiddenException("Only teachers or administrators can use the question bank.");
            }
        }
    }
}
