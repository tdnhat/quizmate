using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Queries.Topics
{
    internal interface ITopicQueryService : IFeatureService
    {
        Task<List<TopicResponse>> ListBySubjectAsync(int subjectId, CancellationToken cancellationToken);

        Task<TopicResponse> GetByIdAsync(int id, CancellationToken cancellationToken);
    }
}
