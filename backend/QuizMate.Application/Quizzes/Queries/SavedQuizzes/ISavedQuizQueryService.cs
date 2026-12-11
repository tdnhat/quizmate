using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.SavedQuizzes.Responses;

namespace QuizMate.Application.Quizzes.Queries.SavedQuizzes
{
    internal interface ISavedQuizQueryService : IFeatureService
    {
        Task<SavedQuizStatusResponse> GetStatusAsync(int quizId, CancellationToken cancellationToken);

        Task<PagingResult<QuizSummaryResponse>> ListAsync(ListQuizzesRequest query, CancellationToken cancellationToken);
    }
}
