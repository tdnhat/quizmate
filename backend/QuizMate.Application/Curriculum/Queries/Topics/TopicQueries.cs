using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Queries.Topics
{
    public record GetTopicsBySubjectQuery(int SubjectId) : IQuery<List<TopicResponse>>;

    internal sealed class GetTopicsBySubjectQueryHandler
        : IQueryHandler<GetTopicsBySubjectQuery, List<TopicResponse>>
    {
        private readonly ITopicQueryService _topicQueryService;

        public GetTopicsBySubjectQueryHandler(ITopicQueryService topicQueryService)
        {
            _topicQueryService = topicQueryService;
        }

        public Task<List<TopicResponse>> HandleAsync(GetTopicsBySubjectQuery query, CancellationToken cancellationToken) =>
            _topicQueryService.ListBySubjectAsync(query.SubjectId, cancellationToken);
    }

    public record GetTopicByIdQuery(int Id) : IQuery<TopicResponse>;

    internal sealed class GetTopicByIdQueryHandler
        : IQueryHandler<GetTopicByIdQuery, TopicResponse>
    {
        private readonly ITopicQueryService _topicQueryService;

        public GetTopicByIdQueryHandler(ITopicQueryService topicQueryService)
        {
            _topicQueryService = topicQueryService;
        }

        public Task<TopicResponse> HandleAsync(GetTopicByIdQuery query, CancellationToken cancellationToken) =>
            _topicQueryService.GetByIdAsync(query.Id, cancellationToken);
    }
}
