using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Curriculum.Queries.Topics
{
    internal sealed class TopicQueryService : ITopicQueryService
    {
        private readonly ITopicRepository _topicRepo;
        private readonly ICurrentUser _currentUser;
        private readonly ICurriculumCache _curriculumCache;

        public TopicQueryService(ITopicRepository topicRepo
            , ICurrentUser currentUser
            , ICurriculumCache curriculumCache)
        {
            _curriculumCache = curriculumCache;
            _topicRepo = topicRepo;
            _currentUser = currentUser;
        }

        public Task<List<TopicResponse>> ListBySubjectAsync(int subjectId, CancellationToken cancellationToken)
        {
            int? callerId = _currentUser.IsAuthenticated ? _currentUser.Id : null;

            return _curriculumCache.GetAsync($"topics:{subjectId}:{callerId}", () =>
                _topicRepo.GetActiveVisibleBySubjectQuery(subjectId, callerId)
                    .AsNoTracking()
                    .OrderBy(topic => topic.DisplayOrder)
                    .ThenBy(topic => topic.Id)
                    .Select(TopicResponse.GetSelection())
                    .ToListAsync(cancellationToken), cancellationToken);
        }

        public async Task<TopicResponse> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            int? callerId = _currentUser.IsAuthenticated ? _currentUser.Id : null;

            return await _topicRepo.GetActiveVisibleByIdQuery(id, callerId, _currentUser.IsAdmin)
                    .AsNoTracking()
                    .Select(TopicResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Topic not found.");
        }
    }
}
