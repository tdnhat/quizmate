using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Curriculum.Queries.Topics
{
    internal sealed class TopicQueryService : ITopicQueryService
    {
        private readonly ITopicRepository _topicRepository;
        private readonly ICurrentUser _currentUser;

        public TopicQueryService(ITopicRepository topicRepository
            , ICurrentUser currentUser)
        {
            _topicRepository = topicRepository;
            _currentUser = currentUser;
        }

        public Task<List<TopicResponse>> ListBySubjectAsync(int subjectId, CancellationToken cancellationToken)
        {
            var isAuthenticated = _currentUser.IsAuthenticated;
            var currentUserId = isAuthenticated ? _currentUser.Id : 0;

            return _topicRepository.GetQuery(topic => topic.IsActive
                    && topic.SubjectId == subjectId
                    && (topic.IsOfficial || (isAuthenticated && topic.OwnerId == currentUserId)))
                .AsNoTracking()
                .OrderBy(topic => topic.DisplayOrder)
                .ThenBy(topic => topic.Id)
                .Select(TopicResponse.GetSelection())
                .ToListAsync(cancellationToken);
        }

        public async Task<TopicResponse> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            var isAuthenticated = _currentUser.IsAuthenticated;
            var isAdmin = _currentUser.IsAdmin;
            var currentUserId = isAuthenticated ? _currentUser.Id : 0;

            return await _topicRepository.GetQuery(topic => topic.Id == id
                        && topic.IsActive
                        && (topic.IsOfficial || isAdmin || (isAuthenticated && topic.OwnerId == currentUserId)))
                    .AsNoTracking()
                    .Select(TopicResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Topic not found.");
        }
    }
}
